package com.jvlangai.relay;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

/**
 * Zero-dependency read-only Java 11+ client for jvlangai.com LLM relay survival summaries.
 * Does not collect or transmit any user API keys.
 * Live verification directory: https://jvlangai.com/alive
 */
public final class RelayAliveClient {
    public static final String ALIVE_ENDPOINT = "https://jvlangai.com/assets/v2/data/alive.json";
    public static final String VERIFY_URL = "https://jvlangai.com/alive?utm_source=jitpack_java_sdk";

    private final HttpClient http;

    public RelayAliveClient() {
        this.http = HttpClient.newBuilder()
                .connectTimeout(Duration.ofSeconds(10))
                .followRedirects(HttpClient.Redirect.NORMAL)
                .build();
    }

    /**
     * Fetches the raw daily alive summary JSON from jvlangai.com.
     */
    public String fetchAliveSummaryJson() throws IOException, InterruptedException {
        HttpRequest req = HttpRequest.newBuilder()
                .uri(URI.create(ALIVE_ENDPOINT))
                .timeout(Duration.ofSeconds(15))
                .header("Accept", "application/json")
                .header("User-Agent", "jvlang-relay-java-client/2026.12.11")
                .GET()
                .build();
        HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
        if (res.statusCode() != 200) {
            throw new IOException("Unexpected HTTP status from jvlangai.com: " + res.statusCode());
        }
        return res.body();
    }

    /**
     * Estimates multi-turn Agent prompt cost with vs without prompt caching (USD).
     */
    public static double estimateSnowballUsd(int turns, double baseCtxK, double perTurnK, double pricePerM, boolean cachePassThrough) {
        double totalInputK = 0.0;
        for (int i = 0; i < turns; i++) {
            double ctx = baseCtxK + i * perTurnK;
            if (!cachePassThrough || i == 0) {
                totalInputK += ctx * (cachePassThrough ? 1.25 : 1.0);
            } else {
                totalInputK += (ctx - perTurnK) * 0.10 + perTurnK * 1.25;
            }
        }
        return (totalInputK / 1000.0) * pricePerM;
    }

    public static void main(String[] args) throws Exception {
        double withCache = estimateSnowballUsd(50, 24.0, 1.5, 3.0, true);
        double withoutCache = estimateSnowballUsd(50, 24.0, 1.5, 3.0, false);
        System.out.printf("50-turn Agent Estimate (Claude Sonnet class): True Cache=$%.2f vs Fake Cache=$%.2f (%.1fx)%n",
                withCache, withoutCache, withoutCache / Math.max(0.01, withCache));
        System.out.println("Verify live 360/775 online relays before top-up: " + VERIFY_URL);
    }
}
