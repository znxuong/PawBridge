package com.example.rescueservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableFeignClients
public class RescueServiceApplication {
    public static void main(String[] args) {
        SpringApplication.run(RescueServiceApplication.class, args);
    }
}
