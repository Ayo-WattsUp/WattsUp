package com.ssafy.wattsup.service;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.nio.charset.StandardCharsets;
import java.security.PublicKey;
import java.security.Signature;
import java.security.cert.CertificateFactory;
import java.security.cert.X509Certificate;
import java.util.Base64;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class HttpSignatureService {

    private static final Logger logger = LoggerFactory.getLogger(HttpSignatureService.class);

    // 공개키를 캐싱하여 불필요한 네트워크 요청을 줄입니다.
    private final Map<String, PublicKey> publicKeyCache = new ConcurrentHashMap<>();
    private final WebClient webClient;

    public HttpSignatureService(WebClient.Builder webClientBuilder) {
        this.webClient = webClientBuilder.build();
    }

    /**
     * 들어온 HttpServletRequest의 서명을 검증합니다.
     * @param request 들어온 요청
     * @return 서명이 유효하면 true, 아니면 false
     */
    public boolean verify(HttpServletRequest request) {
        try {
            // 1. Authorization 헤더 파싱
            String authHeader = request.getHeader("Authorization");
            if (authHeader == null || !authHeader.startsWith("Signature ")) {
                logger.warn("Authorization 헤더가 없거나 형식이 잘못되었습니다.");
                return false;
            }

            Map<String, String> signatureParams = parseSignatureHeader(authHeader);
            String keyId = signatureParams.get("keyId");
            String signatureB64 = signatureParams.get("signature");
            String algorithm = signatureParams.get("algorithm");
            String signedHeaders = signatureParams.get("headers");

            if (keyId == null || signatureB64 == null || algorithm == null || signedHeaders == null) {
                logger.warn("서명에 필요한 파라미터가 부족합니다.");
                return false;
            }

            // keyId의 맨 앞에 있는 '/'를 제거합니다.
            if (keyId.startsWith("/")) {
                keyId = keyId.substring(1);
            }

            // 2. keyId로 공개키 가져오기 (캐시 또는 원격)
            PublicKey publicKey = getPublicKey(keyId);
            if (publicKey == null) {
                logger.error("공개키를 가져오는 데 실패했습니다: {}", keyId);
                return false;
            }

            // 3. 검증할 문자열 생성
            String stringToSign = createStringToSign(request, signedHeaders.split(" "));

            // 4. 서명 검증
            Signature signature = Signature.getInstance("SHA256withRSA");
            signature.initVerify(publicKey);
            signature.update(stringToSign.getBytes(StandardCharsets.UTF_8));

            boolean verified = signature.verify(Base64.getDecoder().decode(signatureB64));
            if (!verified) {
                logger.warn("서명 검증 실패. String to Sign: \n{}", stringToSign);
            }
            return verified;

        } catch (Exception e) {
            logger.error("서명 검증 중 예외 발생", e);
            return false;
        }
    }

    private Map<String, String> parseSignatureHeader(String authHeader) {
        Map<String, String> params = new HashMap<>();
        String[] parts = authHeader.substring("Signature ".length()).split(",");
        for (String part : parts) {
            String[] kv = part.trim().split("=", 2);
            if (kv.length == 2) {
                params.put(kv[0], kv[1].replace("\"", ""));
            }
        }
        return params;
    }

    private String createStringToSign(HttpServletRequest request, String[] headers) {
        logger.info("서명에 사용될 헤더 목록: {}", java.util.Arrays.toString(headers));

        String result = java.util.Arrays.stream(headers)
                .map(headerName -> {
                    String headerValue;
                    if ("(request-target)".equals(headerName)) {
                        headerValue = request.getMethod().toLowerCase() + " " + request.getRequestURI();
                    } else {
                        headerValue = request.getHeader(headerName);
                    }

                    if (headerValue == null) {
                        logger.warn("요청에서 '{}' 헤더를 찾을 수 없습니다! Nginx 설정을 확인하세요.", headerName);
                        // 서명 검증 실패를 유도하기 위해 고의로 잘못된 문자열 반환
                        return "HEADER_NOT_FOUND";
                    }

                    String line = headerName + ": " + headerValue;
                    logger.info("서명 문자열 구성 요소: {}", line);
                    return line;
                })
                .collect(Collectors.joining("\n"));

        return result;
    }

    private PublicKey getPublicKey(String keyId) throws Exception {
        if (publicKeyCache.containsKey(keyId)) {
            return publicKeyCache.get(keyId);
        }

        // SmartThings 공개키 서버에서 PEM 형식의 인증서를 받아옵니다.
        String certUrl = "https://key.smartthings.com/" + keyId;
        String pemCert = webClient.get()
                .uri(certUrl)
                .retrieve()
                .bodyToMono(String.class)
                .block();

        if (pemCert == null) {
            return null;
        }

        CertificateFactory cf = CertificateFactory.getInstance("X.509");
        X509Certificate certificate = (X509Certificate) cf.generateCertificate(
                new java.io.ByteArrayInputStream(pemCert.getBytes())
        );
        PublicKey publicKey = certificate.getPublicKey();

        publicKeyCache.put(keyId, publicKey); // 캐시에 저장
        return publicKey;
    }
}