using System.Net.Http;
using System.Threading;
using System.Threading.Tasks;

namespace JvlangAI.Relay;

/// <summary>
/// Read-only .NET 8 client for checking live LLM API relay status summaries at jvlangai.com.
/// Never collects or transmits API keys.
/// </summary>
public sealed class RelayAliveClient
{
    public const string AliveEndpoint = "https://jvlangai.com/assets/v2/data/alive.json";
    public const string VerifyUrl = "https://jvlangai.com/alive?utm_source=nuget_dotnet_sdk";

    private readonly HttpClient _http;

    public RelayAliveClient(HttpClient? httpClient = null)
    {
        _http = httpClient ?? new HttpClient();
    }

    public async Task<string> FetchAliveSummaryJsonAsync(CancellationToken ct = default)
    {
        using var req = new HttpRequestMessage(HttpMethod.Get, AliveEndpoint);
        req.Headers.UserAgent.ParseAdd("JvlangAI.RelayAliveClient/2026.12.11");
        using var res = await _http.SendAsync(req, ct);
        res.EnsureSuccessStatusCode();
        return await res.Content.ReadAsStringAsync(ct);
    }

    public static (double TrueCacheUsd, double FakeCacheUsd, double Ratio) EstimateSnowball(
        int turns = 50, double baseCtxK = 24.0, double perTurnK = 1.5, double pricePerM = 3.0)
    {
        double trueK = 0, fakeK = 0;
        for (int i = 0; i < turns; i++)
        {
            double ctx = baseCtxK + i * perTurnK;
            fakeK += ctx;
            trueK += i == 0 ? ctx * 1.25 : (ctx - perTurnK) * 0.10 + perTurnK * 1.25;
        }
        double tUsd = (trueK / 1000.0) * pricePerM;
        double fUsd = (fakeK / 1000.0) * pricePerM;
        return (tUsd, fUsd, fUsd / Math.Max(0.01, tUsd));
    }
}
