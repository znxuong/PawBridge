package com.example.apigateway;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.cloud.gateway.filter.GatewayFilterChain;
import org.springframework.cloud.gateway.filter.GlobalFilter;
import org.springframework.cloud.gateway.route.Route;
import org.springframework.core.Ordered;
import org.springframework.http.server.reactive.ServerHttpRequest;
import org.springframework.http.server.reactive.ServerHttpResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ServerWebExchange;
import reactor.core.publisher.Mono;

import java.util.UUID;

import static org.springframework.cloud.gateway.support.ServerWebExchangeUtils.GATEWAY_ROUTE_ATTR;

/**
 * Global filter chay cho moi request di qua API Gateway.
 * - Gan ma request duy nhat (X-Gateway-Request-Id) va ten gateway vao response header.
 * - Ghi log method, path, route da chon, status va thoi gian xu ly.
 */
@Component
public class GatewayLoggingFilter implements GlobalFilter, Ordered {

    private static final Logger log = LoggerFactory.getLogger(GatewayLoggingFilter.class);

    @Override
    public Mono<Void> filter(ServerWebExchange exchange, GatewayFilterChain chain) {
        long startTime = System.currentTimeMillis();
        String requestId = UUID.randomUUID().toString().substring(0, 8);
        ServerHttpRequest request = exchange.getRequest();
        Route route = exchange.getAttribute(GATEWAY_ROUTE_ATTR);
        String routeId = route == null ? "unmatched" : route.getId();
        String method = request.getMethod().name();
        String path = request.getURI().getPath();

        ServerHttpResponse response = exchange.getResponse();
        response.getHeaders().add("X-Gateway-Request-Id", requestId);
        response.beforeCommit(() -> {
            long duration = System.currentTimeMillis() - startTime;
            response.getHeaders().set("X-Gateway-Response-Time-Ms", String.valueOf(duration));
            return Mono.empty();
        });

        log.info("GATEWAY --> requestId={} method={} path={} route={}", requestId, method, path, routeId);

        return chain.filter(exchange).doFinally(signal -> {
            int status = response.getStatusCode() == null ? 0 : response.getStatusCode().value();
            long duration = System.currentTimeMillis() - startTime;
            log.info("GATEWAY <-- requestId={} method={} path={} route={} status={} durationMs={} signal={}",
                    requestId, method, path, routeId, status, duration, signal);
        });
    }

    @Override
    public int getOrder() {
        return -1;
    }
}
