using System.Net.Http.Headers;
using System.Text.Json;

namespace PhoneBox.Agent;

public sealed partial class QuotaMonitor
{
    private volatile QuotaProvider? _openCodeGo;
    private async Task RunOpenCodeGoLoopAsync(CancellationToken ct)
    {
        using var client = new HttpClient(new HttpClientHandler { AllowAutoRedirect = false }) { Timeout = TimeSpan.FromSeconds(12) };
        long next = 0;
        while (!ct.IsCancellationRequested)
        {
            if (config?.Get().ShowOpenCodeQuota() != true)
            {
                _openCodeGo = null;
                next = 0;
            }
            else if (Environment.TickCount64 >= next)
            {
                next = Environment.TickCount64 + 180_000;
                try
                {
                    var key = Environment.GetEnvironmentVariable("OPENCODE_API_KEY");
                    if (string.IsNullOrWhiteSpace(key))
                    {
                        var root = Environment.GetEnvironmentVariable("XDG_DATA_HOME");
                        if (string.IsNullOrWhiteSpace(root)) root = Path.Combine(Home, ".local", "share");
                        using var auth = JsonDocument.Parse(File.ReadAllText(Path.Combine(root, "opencode", "auth.json")));
                        foreach (var id in new[] { "opencode-go", "opencode" })
                            if (auth.RootElement.TryGetProperty(id, out var entry) &&
                                entry.TryGetProperty("type", out var type) && type.GetString() == "api" &&
                                entry.TryGetProperty("key", out var k) && k.ValueKind == JsonValueKind.String &&
                                !string.IsNullOrWhiteSpace(key = k.GetString())) break;
                    }
                    if (string.IsNullOrWhiteSpace(key)) throw new InvalidOperationException();
                    using var request = new HttpRequestMessage(HttpMethod.Get, "https://opencode.ai/inference/go/v1/usage");
                    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", key);
                    using var response = await client.SendAsync(request, ct);
                    if ((int)response.StatusCode == 429) next = Environment.TickCount64 + 900_000;
                    if (!response.IsSuccessStatusCode) throw new HttpRequestException();
                    _openCodeGo = ParseOpenCodeGo(await response.Content.ReadAsStringAsync(ct), DateTimeOffset.UtcNow.ToUnixTimeMilliseconds());
                }
                catch (OperationCanceledException) when (ct.IsCancellationRequested) { return; }
                catch (Exception)
                {
                    _openCodeGo = new QuotaProvider("opencode", "OpenCode", "Go", [], null, null, "Usage unavailable", Source: "opencode-go-api");
                }
            }
            await Task.Delay(TimeSpan.FromSeconds(10), ct);
        }
    }

    internal static QuotaProvider ParseOpenCodeGo(string json, long now)
    {
        using var doc = JsonDocument.Parse(json);
        var usage = doc.RootElement.GetProperty("usage");
        var limits = new List<QuotaLimit>();
        foreach (var (id, label, seconds) in new[] { ("rolling", "5-hour", 18000L), ("weekly", "Weekly", 604800L), ("monthly", "Monthly", 0L) })
        {
            if (!usage.TryGetProperty(id, out var meter) || !meter.TryGetProperty("percent", out var percent) ||
                !percent.TryGetDouble(out var value) || !double.IsFinite(value) || value < 0 || value > 100 ||
                !meter.TryGetProperty("resetsAt", out var reset) || !DateTimeOffset.TryParse(reset.GetString(), out var date))
                continue;
            limits.Add(new QuotaLimit(label, value, date.ToUnixTimeMilliseconds(), seconds == 0 ? null : seconds,
                value >= 95 ? "critical" : value >= 80 ? "warning" : "normal"));
        }
        return new QuotaProvider("opencode", "OpenCode", "Go", limits, null, now,
            limits.Count == 0 ? "Usage unavailable" : null, Source: "opencode-go-api");
    }
}
