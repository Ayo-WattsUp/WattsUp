package com.ssafy.wattsup.config;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;
import lombok.Getter; import lombok.Setter;

@Getter @Setter
@Component
@ConfigurationProperties(prefix = "smartthings")
public class SmartThingsProperties {
    private String clientId;
    private String clientSecret;
    private String redirectUri;
    private String apiBaseUrl;
    private String oauthTokenUrl;
    private boolean signatureRequired;
}
