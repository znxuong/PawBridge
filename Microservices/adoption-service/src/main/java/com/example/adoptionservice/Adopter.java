package com.example.adoptionservice;

import jakarta.persistence.*;

@Entity
public class Adopter {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY) private Long id;
    @Column(nullable = false) private String fullName;
    @Column(nullable = false, unique = true) private String email;
    @Column(nullable = false) private String phone;
    private String address;
    protected Adopter() {}
    public Adopter(String fullName, String email, String phone, String address) {
        this.fullName = fullName; this.email = email; this.phone = phone; this.address = address;
    }
    public Long getId() { return id; }
    public String getFullName() { return fullName; }
    public String getEmail() { return email; }
    public String getPhone() { return phone; }
    public String getAddress() { return address; }
}
