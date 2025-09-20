package com.ssafy.wattsup.common.util;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;

public class KstDateUtils {
    public static final ZoneId KST = ZoneId.of("Asia/Seoul");

    public static Instant toUtcStartOfDay(LocalDate date) {
        return date.atStartOfDay(KST).toInstant();
    }

    public static Instant toUtcEndOfDay(LocalDate date) {
        return date.plusDays(1).atStartOfDay(KST).minusNanos(1).toInstant();
    }

    public static String formatDate(LocalDate date) {
        return date.format(DateTimeFormatter.ISO_LOCAL_DATE);
    }
}
