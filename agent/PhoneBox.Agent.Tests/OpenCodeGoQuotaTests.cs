using PhoneBox.Agent;
using Xunit;

namespace PhoneBox.Agent.Tests;

public sealed class OpenCodeGoQuotaTests
{
    [Fact]
    public void UsesAuthoritativeMetersWithoutInventingBalance()
    {
        var p = QuotaMonitor.ParseOpenCodeGo("""
            {"usage":{"rolling":{"percent":0,"resetsAt":"2026-12-08T14:33:40Z"},"weekly":{"percent":10,"resetsAt":"2026-12-14T00:00:00Z"},"monthly":{"percent":43,"resetsAt":"2026-12-23T18:07:42Z"}}}
            """, 123);
        Assert.Equal("opencode", p.Id);
        Assert.Equal("opencode-go-api", p.Source);
        Assert.Equal(new double[] { 0, 10, 43 }, p.Limits.Select(l => l.Percent).ToArray());
        Assert.All(p.Limits, l => Assert.NotNull(l.ResetsAt));
        Assert.Null(p.Extra);
        Assert.Null(p.Error);
    }

    [Fact]
    public void MissingOrInvalidMetersAreNotReportedAsZero()
    {
        var p = QuotaMonitor.ParseOpenCodeGo("""
            {"usage":{"rolling":{"percent":-1,"resetsAt":"2026-12-08T14:33:40Z"},"weekly":{"percent":101,"resetsAt":"2026-12-14T00:00:00Z"},"monthly":{"percent":43,"resetsAt":"invalid"}}}
            """, 123);
        Assert.Empty(p.Limits);
        Assert.NotNull(p.Error);
    }
}
