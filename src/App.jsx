import { useEffect, useState } from "react";
import "./App.css";

function App() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function fetchGoldBrief() {
    try {
      setLoading(true);
      setError("");

      const response = await fetch("/.netlify/functions/gold-brief");
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.details || result.error || "请求失败");
      }

      setData(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchGoldBrief();
  }, []);

  return (
    <div className="page">
      <div className="card">
        <h1>今日黄金 AI 速读</h1>
        <p className="subtitle">
          自动抓取实时金价、相关新闻，并生成中文速读。
        </p>

        <button onClick={fetchGoldBrief} disabled={loading}>
          {loading ? "正在更新..." : "刷新数据"}
        </button>

        {loading && <p>数据加载中，请稍等...</p>}

        {error && (
          <div className="error">
            <strong>出错了：</strong>
            <p>{String(error)}</p>
          </div>
        )}

        {data && (
          <>
            <section>
              <h2>当前金价</h2>
              <p className="price">
                XAU/USD：{data.gold.price || "暂无"} 美元 / 盎司
              </p>
              <div className="grid">
                <p>Bid：{data.gold.bid || "暂无"}</p>
                <p>Ask：{data.gold.ask || "暂无"}</p>
                <p>涨跌：{data.gold.change || "暂无"}</p>
                <p>涨跌幅：{data.gold.changePercent || "暂无"}%</p>
              </div>
            </section>

            <section>
              <h2>最新 3 条新闻</h2>
              <ol className="news-list">
                {data.news.map((item, index) => (
                  <li key={index}>
                    <a href={item.url} target="_blank" rel="noreferrer">
                      {item.title}
                    </a>
                    <p>
                      来源：{item.source || "未知"} ｜ 发布时间：
                      {item.publishedAt
                        ? new Date(item.publishedAt).toLocaleString()
                        : "未知"}
                    </p>
                  </li>
                ))}
              </ol>
            </section>

            <section>
              <h2>AI 速读</h2>
              <div className="summary">
                {data.summary.split("\n").map((line, index) => (
                  <p key={index}>{line}</p>
                ))}
              </div>
            </section>

            <p className="time">
              更新时间：{new Date(data.updatedAt).toLocaleString()}
            </p>
          </>
        )}
      </div>
    </div>
  );
}

export default App;
