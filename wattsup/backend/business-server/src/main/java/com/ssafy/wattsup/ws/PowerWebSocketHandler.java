package com.ssafy.wattsup.ws;

import lombok.extern.slf4j.Slf4j;
import org.springframework.web.socket.*;
import org.springframework.web.socket.handler.TextWebSocketHandler;

import java.util.Collections;
import java.util.HashSet;
import java.util.Set;

@Slf4j
public class PowerWebSocketHandler extends TextWebSocketHandler {
    private final Set<WebSocketSession> sessions = Collections.synchronizedSet(new HashSet<>());

    @Override public void afterConnectionEstablished(WebSocketSession session) { sessions.add(session); }
    @Override public void afterConnectionClosed(WebSocketSession session, CloseStatus status){ sessions.remove(session); }

    public void broadcast(String json) {
        synchronized (sessions) {
            for (WebSocketSession s : sessions) {
                try { s.sendMessage(new TextMessage(json)); }
                catch (Exception e) { log.warn("WS send failed", e); }
            }
        }
    }
}
