package com.example.petservice;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class PetDataInitializer implements CommandLineRunner {
    private final SpeciesRepository speciesRepo;
    private final BreedRepository breedRepo;
    private final PetRepository petRepo;

    public PetDataInitializer(SpeciesRepository speciesRepo, BreedRepository breedRepo, PetRepository petRepo) {
        this.speciesRepo = speciesRepo;
        this.breedRepo = breedRepo;
        this.petRepo = petRepo;
    }

    @Override
    public void run(String... args) {
        if (speciesRepo.count() > 0 || petRepo.count() > 0) {
            return;
        }

        Species dog = speciesRepo.save(new Species("Dog"));
        Species cat = speciesRepo.save(new Species("Cat"));
        Species rabbit = speciesRepo.save(new Species("Rabbit"));
        Species bird = speciesRepo.save(new Species("Bird"));
        Species hamster = speciesRepo.save(new Species("Hamster"));
        Species tortoise = speciesRepo.save(new Species("Tortoise"));

        Breed mixedDog = breedRepo.save(new Breed("Mixed Breed", dog.getId()));
        Breed domesticCat = breedRepo.save(new Breed("Domestic Shorthair", cat.getId()));
        Breed hollandLop = breedRepo.save(new Breed("Holland Lop", rabbit.getId()));
        Breed budgie = breedRepo.save(new Breed("Budgerigar", bird.getId()));
        Breed syrian = breedRepo.save(new Breed("Syrian Hamster", hamster.getId()));
        Breed hermann = breedRepo.save(new Breed("Hermann's Tortoise", tortoise.getId()));

        petRepo.save(new Pet("Biscuit", dog.getId(), mixedDog.getId(),
                "Biscuit is a gentle, curious young dog who loves morning walks and settles calmly once he feels safe.", "/pets/biscuit.webp", null));
        petRepo.save(new Pet("Mochi", cat.getId(), domesticCat.getId(),
                "Mochi is an affectionate tabby kitten rescued from a quiet alley. She enjoys sunny windowsills and feather toys.", "/pets/mochi.webp", null));
        petRepo.save(new Pet("Clover", rabbit.getId(), hollandLop.getId(),
                "Clover is a soft-natured house rabbit who loves fresh greens, cardboard tunnels and peaceful evenings.", "/pets/clover.webp", null));
        petRepo.save(new Pet("Pip", bird.getId(), budgie.getId(),
                "Pip is a cheerful, talkative budgie who greets the morning with soft chirps and loves climbing wooden perches.", "/pets/pip.webp", null));
        petRepo.save(new Pet("Peanut", hamster.getId(), syrian.getId(),
                "Peanut is an active golden hamster who loves deep bedding, quiet wheels and gathering sunflower seeds.", "/pets/peanut.webp", null));
        petRepo.save(new Pet("Pebble", tortoise.getId(), hermann.getId(),
                "Pebble is a calm, hardy tortoise who thrives in a warm enclosure with UVB light and leafy greens.", "/pets/pebble.webp", null));
    }
}
