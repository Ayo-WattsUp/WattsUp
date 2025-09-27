package com.ssafy.wattsup.forecast.service;

import java.util.List;
import com.ssafy.wattsup.recommendation.dto.response.ForecastDoc;

public interface ForecastService {
    List<ForecastDoc> getForecastsByLocationId(Long userId, String locationId);
}