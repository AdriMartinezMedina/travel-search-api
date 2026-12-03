-- Initial schema. Portable SQL that runs unchanged on PostgreSQL (shared demo database) and H2 (local and tests).
-- Hibernate only validates it (spring.jpa.hibernate.ddl-auto=validate); changes go in new V<n>__*.sql files.

-- Hibernate's default ids: one sequence per entity, allocated in blocks of 50
create sequence flight_seq start with 1 increment by 50;
create sequence hotel_seq start with 1 increment by 50;
create sequence booking_seq start with 1 increment by 50;

create table flight (
    id              bigint         not null primary key,
    flight_number   varchar(8)     not null,
    airline         varchar(255)   not null,
    origin          varchar(3)     not null,
    destination     varchar(3)     not null,
    departure_time  timestamp(6)   not null,
    arrival_time    timestamp(6)   not null,
    price           numeric(10, 2) not null,
    seats_available integer        not null,
    version         bigint         not null
);
create index idx_flight_route_departure on flight (origin, destination, departure_time);

create table hotel (
    id                  bigint         not null primary key,
    name                varchar(255)   not null,
    city                varchar(255)   not null,
    city_key            varchar(255)   not null,
    stars               integer        not null,
    rating              numeric(3, 1)  not null,
    price_per_night     numeric(10, 2) not null,
    total_rooms         integer        not null,
    max_guests_per_room integer        not null
);
create index idx_hotel_city on hotel (city_key);

create table booking (
    id           bigint                      not null primary key,
    reference    varchar(9)                  not null,
    type         varchar(255)                not null,
    flight_id    bigint,
    hotel_id     bigint,
    holder_name  varchar(255)                not null,
    email        varchar(255)                not null,
    quantity     integer                     not null,
    check_in     date,
    check_out    date,
    total_price  numeric(10, 2)              not null,
    status       varchar(255)                not null,
    created_at   timestamp(6) with time zone not null,
    cancelled_at timestamp(6) with time zone,
    constraint uk_booking_reference unique (reference),
    constraint ck_booking_type check (type in ('FLIGHT', 'HOTEL')),
    constraint ck_booking_status check (status in ('CONFIRMED', 'CANCELLED')),
    constraint fk_booking_flight foreign key (flight_id) references flight (id),
    constraint fk_booking_hotel foreign key (hotel_id) references hotel (id)
);
