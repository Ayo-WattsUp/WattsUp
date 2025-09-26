package com.ssafy.wattsup.user.repository;

import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.ssafy.wattsup.user.entity.UserEntity;

public interface UserRepository extends JpaRepository<UserEntity, Long> {
    Optional<UserEntity> findByUserId(Long userId);

    Optional<UserEntity> findByLocationId(String locationId);

    Optional<UserEntity> findByConnectionCode(String connectionCode);
}
