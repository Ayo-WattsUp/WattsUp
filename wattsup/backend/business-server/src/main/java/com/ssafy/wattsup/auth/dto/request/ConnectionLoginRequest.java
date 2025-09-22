package com.ssafy.wattsup.auth.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ConnectionLoginRequest {
    @NotBlank
    private String connectionCode;
}
