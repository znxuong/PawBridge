# PawMate - Microservices

The project implements the three core services defined in the PawMate domain
document. Each service owns its database and references another service's
records by ID; services coordinate through HTTP APIs and AMQP events.

| Service | Port | H2 database | Responsibility |
|---|---:|---|---|
| `rescue-service` | 8081 | `data/rescue-db` | Rescue reports, cases, teams, treatment and rescue completion |
| `pet-service` | 8082 | `data/pet-db` | Pet profiles, species, breeds, images, health records and adoption status |
| `adoption-service` | 8083 | `data/adoption-db` | Adopters, applications, reviews, agreements and handovers |
| `notification-service` | 8084 | `data/notification-db` | Consumes adoption events and stores processed notifications |

## Lab 3: asynchronous notifications with RabbitMQ

The synchronous flow remains unchanged for validating an adopter and checking
that a pet is available. After the adoption request is saved, Adoption Service
publishes an `ADOPTION_REQUEST_CREATED` event and returns without waiting for
Notification Service to process it.

The event uses a durable topic exchange (`pawmate.events`), routing key
`adoption.request.created`, and durable queue
`pawmate.adoption-request.created`. Messages are JSON and marked persistent.
Notification Service consumes with `@RabbitListener`, saves a notification
record, then acknowledges the message. An event ID makes consumer processing
idempotent if RabbitMQ redelivers after a failure.

### Start and test

For a local Lab 3 run, requires JDK 21+, Maven 3.9+ and Docker Compose.

```shell
Copy-Item .env.example .env
# Set local RabbitMQ credentials in .env before starting
docker compose up -d rabbitmq
mvn clean package
```

Run each service jar in a separate terminal:

```shell
java -jar rescue-service/target/rescue-service-0.0.1-SNAPSHOT.jar
java -jar pet-service/target/pet-service-0.0.1-SNAPSHOT.jar
java -jar adoption-service/target/adoption-service-0.0.1-SNAPSHOT.jar
java -jar notification-service/target/notification-service-0.0.1-SNAPSHOT.jar
```

RabbitMQ's management UI is at `http://localhost:15672`; sign in with the
credentials set in `.env`. In the UI, inspect the queue
`pawmate.adoption-request.created`.

To prove buffering and redelivery after a consumer restart:

1. Start the broker and all four services. Create an adopter and an available
   pet using the Lab 2 APIs.
2. Stop only Notification Service (Ctrl+C). Submit
   `POST http://127.0.0.1:8083/api/adoption-requests` with
   `{"petId":1,"adopterId":1}`. The request returns while the consumer is off.
3. In the RabbitMQ UI, confirm the queue's **Ready** count increases.
4. Restart Notification Service. The queue's **Ready** count returns to zero;
   `GET http://127.0.0.1:8084/api/notifications` shows the processed event.

The queue and message durability settings cover a stopped consumer while the
broker is running. They are not a substitute for publisher confirms or a
transactional outbox when guaranteeing delivery across broker failures.

### Event contract

```json
{
  "eventId": "unique UUID",
  "eventType": "ADOPTION_REQUEST_CREATED",
  "occurredAt": "UTC timestamp",
  "adoptionRequestId": 1,
  "adopterId": 1,
  "petId": 1
}
```

### Documentation consulted

- [Spring Boot 3.3 AMQP support](https://docs.spring.io/spring-boot/3.3/reference/messaging/amqp.html)
- [Spring AMQP sending messages](https://docs.spring.io/spring-amqp/reference/amqp/sending-messages.html)
- [Spring AMQP asynchronous consumers](https://docs.spring.io/spring-amqp/reference/amqp/receiving-messages/async-consumer.html)
- [RabbitMQ queues and durability](https://www.rabbitmq.com/docs/queues)

## Lab 4: Docker Compose deployment

Copy `.env.example` to `.env` and set a local RabbitMQ username/password. Do
not commit `.env`; it is excluded by `.gitignore`. Docker Compose builds the
four Spring Boot images from the root context and starts the entire stack:

```shell
Copy-Item .env.example .env
# Edit .env
docker compose up --build -d
docker compose ps
```

Service API ports are bound to localhost: 8081 (Rescue), 8082 (Pet), 8083
(Adoption) and 8084 (Notification). RabbitMQ AMQP and Management are exposed at
localhost:5672 and localhost:15672. View logs using
`docker compose logs -f adoption-service notification-service`.

Compose service DNS is used inside the bridge network: Rescue and Adoption
call `http://pet-service:8082`, while Adoption and Notification connect to
`rabbitmq:5672`. The host port mappings are only for local API/testing tools.
`depends_on: condition: service_healthy` gates startup on Pet Service and
RabbitMQ. Spring service healthchecks call their existing read APIs, which
also verify that the application database is reachable.

The project uses embedded H2 file databases, not a separate database server.
Each service writes under `/app/data` to its own named volume
(`rescue-data`, `pet-data`, `adoption-data`, `notification-data`); the broker
also has `rabbitmq-data`. Recreating a service container keeps its volume:

```shell
docker compose up -d --force-recreate pet-service
```

`docker compose down` preserves named volumes. `docker compose down -v`
deletes them and therefore deletes local databases and queued messages.

### Lab 4 verification steps

1. Run `docker compose up --build -d`, then `docker compose ps` and verify all
   services become healthy.
2. Use the existing Rescue/Pet/Adoption API workflow to create an available
   pet and adopter. Submit an adoption request and verify it appears at
   `GET http://localhost:8084/api/notifications`.
3. Stop only the consumer with `docker compose stop notification-service`.
   Submit another valid request; verify RabbitMQ Management shows a Ready
   message in `pawmate.adoption-request.created`. Run
   `docker compose start notification-service` and verify the notification
   appears and Ready returns to zero.
4. Create/list a pet, recreate Pet Service with the command above, and list
   again to verify H2 data survived through `pet-data`.
5. Pause Pet Service using `docker compose pause pet-service`; submit an
   adoption request and expect HTTP 503 after the configured 2-second connect
   / 3-second read timeout. Run `docker compose unpause pet-service` and retry
   with a valid available pet; the request should succeed.

Documentation consulted for this deployment:

- [Spring Boot with Docker](https://spring.io/guides/gs/spring-boot-docker)
- [Docker Compose Quickstart](https://docs.docker.com/compose/gettingstarted/)
- [Networking in Compose](https://docs.docker.com/compose/how-tos/networking/)
- [Control startup order and health checks](https://docs.docker.com/compose/how-tos/startup-order/)

## Frontend integration

The React app in `../frontend/` now calls the real services instead of using
mock pet data. Start the backend first (at minimum `pet-service`,
`adoption-service` and `rescue-service`), then:

```shell
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:5173/`. Vite proxies API calls to the right service, so
the browser never needs CORS:

| Frontend path | Target |
|---|---|
| `/api/pets`, `/api/species`, `/api/breeds` | `http://127.0.0.1:8082` |
| `/api/adopters`, `/api/adoption-requests` | `http://127.0.0.1:8083` |
| `/api/rescue-reports` | `http://127.0.0.1:8081` |

The adoption form creates an adopter and then an adoption request. Reusing the
same email returns the existing adopter, so resubmitting does not hit the unique
email constraint. The rescue form on the home page now creates a real report.

For a production build, run `npm run build` and serve `../frontend/dist` behind
a reverse proxy that applies the same path routing, or set `VITE_API_BASE` to a
gateway origin. `npm run preview` uses the same proxy table for a local check.

## Main API workflow

1. Submit a report: `POST /api/rescue-reports` on port 8081 with
   `{"description":"Injured stray dog","location":"District 1","initialCondition":"Needs care"}`.
2. Register a team with `POST /api/rescue-teams` and `{"name":"Team A"}`.
   Create a case: `POST /api/rescue-cases` with `{"reportId":1,"teamId":1}`.
   Record care at `POST /api/rescue-cases/{id}/treatments`.
3. Create species/breeds as needed (`POST /api/species`, `POST /api/breeds` on
   port 8082).
4. Complete rescue: `POST /api/rescue-cases/{id}/complete` with
   `{"name":"Lucky","speciesId":1,"breedId":1}`. This creates a pet profile in Pet Service.
   Find eligible pets using `GET /api/pets?status=AVAILABLE`.
5. Register an adopter (`POST /api/adopters` on port 8083), then submit an
   application (`POST /api/adoption-requests` with `{"petId":1,"adopterId":1}`).
6. Review with `POST /api/adoption-requests/{id}/review` and
   `{"decision":"APPROVED","comment":"Home checked"}`. Approval reserves the pet.
   Schedule with `POST /api/adoption-requests/{id}/handover` and
   `{"scheduledAt":"2026-12-10T10:00:00"}`, then finish at
   `POST /api/handovers/{id}/complete`; this marks the pet adopted.
   Pet images and health records are managed at `/api/pets/{id}/images` and
   `/api/pets/{id}/health-records`. Cancelling an approved request reopens the
   pet profile.

All service-specific API routes are under `/api`. No authentication or access
control service is included, matching the scope described in the domain
document.
