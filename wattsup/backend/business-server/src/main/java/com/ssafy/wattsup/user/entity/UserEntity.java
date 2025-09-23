package com.ssafy.wattsup.user.entity;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Entity
@Table(name = "users")
public class UserEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private Long userId;

    @Column(name = "location_id", nullable = false, unique = true)
    private String locationId;

    @Column(length = 100)
    private String nickname;

    @Column(name = "profile_img_url", length = 2048)
    private String profileImgUrl;

    @Column(name = "household_members", nullable = false)
    private Integer householdMembers = 1;

    @Column(name = "connection_code", length = 10, unique = true)
    private String connectionCode;

    @Column(name = "st_access_token", length = 2048)
    private String stAccessToken;

    @Column(name = "st_refresh_token", length = 2048)
    private String stRefreshToken;

    @Column(name = "created_at", columnDefinition = "timestamp")
    private LocalDateTime createdAt;

    @Column(name = "updated_at", columnDefinition = "timestamp")
    private LocalDateTime updatedAt;

    @PrePersist
    public void onCreate() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = this.createdAt;
        if (this.householdMembers == null)
            this.householdMembers = 1; // 안전망
    }

    @PreUpdate
    public void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}