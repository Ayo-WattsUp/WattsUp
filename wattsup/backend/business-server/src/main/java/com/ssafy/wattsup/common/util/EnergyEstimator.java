package com.ssafy.wattsup.common.util;

public class EnergyEstimator {

    public static double pickRatedPower(Double productRated, Double deviceRated, Double avgOnPower) {
        if (productRated != null && productRated > 0)
            return productRated;
        if (deviceRated != null && deviceRated > 0)
            return deviceRated;
        if (avgOnPower != null && avgOnPower > 0)
            return avgOnPower;
        return 100.0; // fallback default
    }

    public static double estimateWh(long onSeconds, double ratedPowerW) {
        return (onSeconds / 3600.0) * ratedPowerW;
    }
}
