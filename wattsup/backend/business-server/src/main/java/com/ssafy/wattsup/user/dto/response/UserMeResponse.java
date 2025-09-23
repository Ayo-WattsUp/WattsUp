package com.ssafy.wattsup.user.dto.response;

import java.time.LocalDateTime;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class UserMeResponse {
    private Long userId;
    private String locationId;
    private String nickname;
    private String profileImgUrl;
    private Integer householdMembers;
    private String connectionCode;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
}
