package com.ssafy.wattsup.auth.service.impl;

import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.Date;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import com.ssafy.wattsup.auth.service.TokenIssuer;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.SignatureAlgorithm; // JJWT enum
import io.jsonwebtoken.security.Keys;

@Service
public class JwtTokenIssuer implements TokenIssuer {

    private final Key key;
    private final long ttlMillis;

    public JwtTokenIssuer(@Value("${security.jwt.secret}") String secret,
            @Value("${security.jwt.ttl-seconds:604800}") long ttlSeconds) {
        this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
        this.ttlMillis = ttlSeconds * 1000L;
    }

    @Override
    public String issue(Long userId, String email) {
        long now = System.currentTimeMillis();
        return Jwts.builder()
                .claim("userId", userId)
                .claim("email", email)
                .setIssuedAt(new Date(now))
                .setExpiration(new Date(now + ttlMillis))
                .signWith(key, SignatureAlgorithm.HS256)
                .compact();
    }

    @Override
    public Long verifyAndGetUserId(String token) {
        Claims c = Jwts.parserBuilder().setSigningKey(key).build()
                .parseClaimsJws(token).getBody();
        Object id = c.get("userId");
        if (id instanceof Number num)
            return num.longValue();
        if (id instanceof String s)
            return Long.parseLong(s);
        return null;
    }
}
