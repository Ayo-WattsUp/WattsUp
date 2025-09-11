package com.ssafy.wattsup.service;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.reactive.function.client.WebClient;

import java.security.KeyFactory;
import java.security.PublicKey;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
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
            signature.update(stringToSign.getBytes());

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
        return java.util.Arrays.stream(headers)
                .map(headerName -> {
                    String headerValue;
                    if ("(request-target)".equals(headerName)) {
                        headerValue = request.getMethod().toLowerCase() + " " + request.getRequestURI();
                    } else {
                        headerValue = request.getHeader(headerName);
                    }
                    return headerName + ": " + headerValue;
                })
                .collect(Collectors.joining("\n"));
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

        // PEM 형식에서 Base64 인코딩된 키 부분만 추출합니다.
        String base64Key = pemCert
                .replace("-----BEGIN PUBLIC KEY-----", "")
                .replace("-----END PUBLIC KEY-----", "")
                .replaceAll("\\s", "");

        byte[] keyBytes = Base64.getDecoder().decode(base64Key);
        X509EncodedKeySpec spec = new X509EncodedKeySpec(keyBytes);
        KeyFactory kf = KeyFactory.getInstance("RSA");
        PublicKey publicKey = kf.generatePublic(spec);

        publicKeyCache.put(keyId, publicKey); // 캐시에 저장
        return publicKey;
    }
}