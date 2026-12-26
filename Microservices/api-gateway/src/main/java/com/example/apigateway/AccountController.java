package com.example.apigateway;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseCookie;
import org.springframework.http.server.PathContainer;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.server.ServerWebExchange;
import org.springframework.web.server.WebFilter;
import org.springframework.web.server.WebFilterChain;
import reactor.core.publisher.Mono;
import reactor.core.scheduler.Schedulers;

@RestController
@RequestMapping("/api/auth")
class AccountController {
    private static final Duration SESSION_AGE = Duration.ofHours(12);
    private final JdbcTemplate db;
    private final boolean secureCookie;
    private final BCryptPasswordEncoder passwords = new BCryptPasswordEncoder(12);
    private final String fallbackHash = passwords.encode(UUID.randomUUID().toString());

    AccountController(JdbcTemplate db,
                      @Value("${AUTH_SECURE_COOKIE:false}") boolean secureCookie,
                      @Value("${AUTH_ADMIN_EMAIL:}") String adminEmail,
                      @Value("${AUTH_ADMIN_PASSWORD:}") String adminPassword) {
        this.db = db;
        this.secureCookie = secureCookie;
        db.execute("""
                CREATE TABLE IF NOT EXISTS accounts (
                    email VARCHAR(254) PRIMARY KEY,
                    password_hash VARCHAR(60) NOT NULL,
                    account_role VARCHAR(16) NOT NULL
                )
                """);
        db.execute("ALTER TABLE accounts ADD COLUMN IF NOT EXISTS full_name VARCHAR(120)");
        db.execute("ALTER TABLE accounts ADD COLUMN IF NOT EXISTS phone VARCHAR(25)");
        db.execute("ALTER TABLE accounts ADD COLUMN IF NOT EXISTS address VARCHAR(250)");
        db.execute("""
                CREATE TABLE IF NOT EXISTS account_sessions (
                    session_id VARCHAR(72) PRIMARY KEY,
                    email VARCHAR(254) NOT NULL REFERENCES accounts(email),
                    expires_at BIGINT NOT NULL
                )
                """);
        if (!adminEmail.isBlank() || !adminPassword.isBlank()) {
            String email = emailOf(adminEmail);
            checkPassword(adminPassword);
            try {
                createAccount(new User(email, "ADMIN", null, null, null), adminPassword);
            } catch (DuplicateKeyException existingAccount) {
                if (!"ADMIN".equals(findAccount(email).role())) {
                    throw new IllegalStateException("Configured admin email belongs to a member account");
                }
            }
        }
    }

    @PostMapping(path = "/register", consumes = MediaType.APPLICATION_JSON_VALUE)
    @ResponseStatus(HttpStatus.CREATED)
    Mono<User> register(@RequestBody Registration input, ServerWebExchange exchange) {
        return Mono.fromCallable(() -> {
            String email = emailOf(input.email());
            checkPassword(input.password());
            Profile profile = validateProfile(new Profile(input.fullName(), input.phone(), null));
            User user = new User(email, "MEMBER", profile.fullName(), profile.phone(), profile.address());
            try {
                createAccount(user, input.password());
            } catch (DuplicateKeyException duplicate) {
                throw new ResponseStatusException(HttpStatus.CONFLICT);
            }
            return startSession(user, exchange);
        }).subscribeOn(Schedulers.boundedElastic());
    }

    @PostMapping(path = "/login", consumes = MediaType.APPLICATION_JSON_VALUE)
    Mono<User> login(@RequestBody Credentials credentials, ServerWebExchange exchange) {
        return Mono.fromCallable(() -> {
            String email = emailOf(credentials.email());
            String password = credentials.password();
            if (password == null || password.getBytes(StandardCharsets.UTF_8).length > 72) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            Account account = findAccount(email);
            boolean matches = passwords.matches(password, account == null ? fallbackHash : account.passwordHash());
            if (!matches || account == null) {
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED);
            }
            return startSession(new User(email, account.role(), account.fullName(), account.phone(), account.address()), exchange);
        }).subscribeOn(Schedulers.boundedElastic());
    }

    @GetMapping("/me")
    Mono<User> me(ServerWebExchange exchange) {
        return currentUser(exchange).switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.UNAUTHORIZED)));
    }

    @PutMapping(path = "/me", consumes = MediaType.APPLICATION_JSON_VALUE)
    Mono<User> updateProfile(@RequestBody Profile input, ServerWebExchange exchange) {
        return me(exchange).flatMap(user -> Mono.fromCallable(() -> {
            Profile profile = validateProfile(input);
            db.update("UPDATE accounts SET full_name = ?, phone = ?, address = ? WHERE email = ?",
                    profile.fullName(), profile.phone(), profile.address(), user.email());
            return new User(user.email(), user.role(), profile.fullName(), profile.phone(), profile.address());
        }).subscribeOn(Schedulers.boundedElastic()));
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    Mono<Void> logout(ServerWebExchange exchange) {
        return Mono.fromRunnable(() -> {
            revokeSession(exchange);
            setCookie(exchange, "", Duration.ZERO);
        }).subscribeOn(Schedulers.boundedElastic()).then();
    }

    Mono<User> currentUser(ServerWebExchange exchange) {
        return Mono.fromCallable(() -> {
            String token = sessionToken(exchange);
            if (token == null) return null;
            return db.query("""
                    SELECT a.email, a.account_role, a.full_name, a.phone, a.address FROM accounts a
                    JOIN account_sessions s ON a.email = s.email
                    WHERE s.session_id = ? AND s.expires_at > ?
                    """, (row, index) -> new User(row.getString(1), row.getString(2), row.getString(3), row.getString(4), row.getString(5)),
                    token, Instant.now().toEpochMilli()).stream().findFirst().orElse(null);
        }).subscribeOn(Schedulers.boundedElastic());
    }

    private Account findAccount(String email) {
        return db.query("SELECT password_hash, account_role, full_name, phone, address FROM accounts WHERE email = ?",
                (row, index) -> new Account(row.getString(1), row.getString(2), row.getString(3), row.getString(4), row.getString(5)), email)
                .stream().findFirst().orElse(null);
    }

    private void createAccount(User user, String password) {
        db.update("INSERT INTO accounts (email, password_hash, account_role, full_name, phone, address) VALUES (?, ?, ?, ?, ?, ?)",
                user.email(), passwords.encode(password), user.role(), user.fullName(), user.phone(), user.address());
    }

    private User startSession(User user, ServerWebExchange exchange) {
        revokeSession(exchange);
        String token = UUID.randomUUID().toString() + UUID.randomUUID();
        Instant now = Instant.now();
        db.update("DELETE FROM account_sessions WHERE expires_at <= ?", now.toEpochMilli());
        db.update("INSERT INTO account_sessions VALUES (?, ?, ?)", token, user.email(),
                now.plus(SESSION_AGE).toEpochMilli());
        setCookie(exchange, token, SESSION_AGE);
        return user;
    }

    private void revokeSession(ServerWebExchange exchange) {
        String token = sessionToken(exchange);
        if (token != null) db.update("DELETE FROM account_sessions WHERE session_id = ?", token);
    }

    private String sessionToken(ServerWebExchange exchange) {
        var cookie = exchange.getRequest().getCookies().getFirst("pawbridge_session");
        return cookie != null && cookie.getValue().length() == 72 ? cookie.getValue() : null;
    }

    private void setCookie(ServerWebExchange exchange, String value, Duration age) {
        exchange.getResponse().addCookie(ResponseCookie.from("pawbridge_session", value)
                .httpOnly(true).secure(secureCookie).sameSite("Strict").path("/").maxAge(age).build());
    }

    private static String emailOf(String value) {
        String email = value == null ? "" : value.strip().toLowerCase(Locale.ROOT);
        if (email.length() > 254 || !email.matches("[^@\\s]+@[^@\\s]+\\.[^@\\s]+")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return email;
    }

    private static void checkPassword(String password) {
        if (password == null || password.length() < 10 || password.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
    }

    private static Profile validateProfile(Profile input) {
        String fullName = input.fullName() == null ? "" : input.fullName().strip();
        String phone = input.phone() == null ? "" : input.phone().strip();
        String address = input.address() == null ? "" : input.address().strip();
        if (fullName.length() < 2 || fullName.length() > 120 || phone.length() > 25
                || !phone.matches("\\+?[0-9][0-9 ()-]*")
                || !phone.replaceAll("[^0-9]", "").matches("[0-9]{8,15}") || address.length() > 250) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        return new Profile(fullName, phone, address.isEmpty() ? null : address);
    }

    record Credentials(String email, String password) {}
    record Registration(String email, String password, String fullName, String phone) {}
    record Profile(String fullName, String phone, String address) {}
    record User(String email, String role, String fullName, String phone, String address) {}
    private record Account(String passwordHash, String role, String fullName, String phone, String address) {}
}

@Component
class AccountAccessFilter implements WebFilter {
    private final AccountController accounts;

    AccountAccessFilter(AccountController accounts) {
        this.accounts = accounts;
    }

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, WebFilterChain chain) {
        String path = exchange.getRequest().getPath().pathWithinApplication().elements().stream()
                .map(element -> element instanceof PathContainer.PathSegment segment
                        ? segment.valueToMatch() : element.value())
                .collect(Collectors.joining());
        String method = exchange.getRequest().getMethod().name();
        boolean authApi = path.startsWith("/api/auth/");
        boolean gatewayManagement = path.equals("/actuator/gateway") || path.startsWith("/actuator/gateway/");
        boolean protectedEndpoint = gatewayManagement ||
                (path.startsWith("/api/") && !authApi && !isPublic(method, path));

        if (authApi || protectedEndpoint) {
            exchange.getResponse().getHeaders().setCacheControl("no-store");
            if (!method.equals("GET") && !"1".equals(exchange.getRequest().getHeaders().getFirst("X-PawBridge-Request"))) {
                return Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN));
            }
        }
        if (!protectedEndpoint) return chain.filter(exchange);

        return accounts.currentUser(exchange)
                .switchIfEmpty(Mono.error(new ResponseStatusException(HttpStatus.UNAUTHORIZED)))
                .flatMap(user -> "ADMIN".equals(user.role())
                        ? chain.filter(exchange)
                        : Mono.error(new ResponseStatusException(HttpStatus.FORBIDDEN)));
    }

    private boolean isPublic(String method, String path) {
        return switch (method) {
            case "GET" -> path.equals("/api/pets") || path.matches("/api/pets/[0-9]+(?:/images)?")
                    || path.equals("/api/species") || path.equals("/api/breeds");
            case "POST" -> path.equals("/api/rescue-reports") || path.equals("/api/adopters")
                    || path.equals("/api/adoption-requests");
            default -> false;
        };
    }
}
