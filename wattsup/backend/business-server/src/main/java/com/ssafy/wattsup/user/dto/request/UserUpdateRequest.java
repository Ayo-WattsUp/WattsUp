package com.ssafy.wattsup.user.dto.request;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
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
public class UserUpdateRequest {

    @NotBlank
    private String locationId;

    @NotBlank
    private String nickname;

    @Size(max = 2048)
    private String profileImgUrl;

    @Min(1)
    private Integer householdMembers;
}
