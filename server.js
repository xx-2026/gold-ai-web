import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import axios from "axios";
import OpenAI from "openai";

dotenv.config();

console.log("新版 server.js 正在运行");

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("后端正常运行");
});

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
  timeout: 30000,
});

app.get("/api/gold-brief", async (req, res) => {
  try {
    console.log("开始抓取金价...");

    const goldResponse = await axios.get("https://www.goldapi.io/api/XAU/USD", {
      headers: {
        "x-access-token": process.env.GOLD_API_KEY,
        "Content-Type": "application/json",
      },
      timeout: 30000,
    });

    const gold = goldResponse.data;
    console.log("金价抓取成功：", gold.price);

    let news = [];

    try {
      console.log("开始抓取新闻...");

      const newsResponse = await axios.get("https://newsapi.org/v2/everything", {
        params: {
          q: "gold price",
          searchIn: "title,description",
          language: "en",
          sortBy: "publishedAt",
          pageSize: 3,
          apiKey: process.env.NEWS_API_KEY,
        },
        timeout: 30000,
      });

      news = (newsResponse.data.articles || []).slice(0, 3).map((item) => ({
        title: item.title,
        source: item.source?.name,
        url: item.url,
        publishedAt: item.publishedAt,
        description: item.description,
      }));

      console.log("新闻抓取成功：", news.length, "条");
    } catch (newsError) {
      console.error("新闻抓取失败，使用备用新闻：", newsError.response?.data || newsError.message);

      news = [
        {
          title: "NewsAPI 暂时超时，当前使用备用新闻数据",
          source: "Local fallback",
          url: "https://newsapi.org",
          publishedAt: new Date().toISOString(),
          description: "新闻接口暂时没有返回，但金价数据已经成功获取。",
        },
        {
          title: "黄金价格通常受美元、利率和避险情绪影响",
          source: "Local fallback",
          url: "https://newsapi.org",
          publishedAt: new Date().toISOString(),
          description: "当市场避险情绪上升、美元走弱或降息预期增强时，黄金通常更受关注。",
        },
        {
          title: "MVP 阶段可以先保证金价和 AI 总结流程跑通",
          source: "Local fallback",
          url: "https://newsapi.org",
          publishedAt: new Date().toISOString(),
          description: "后续可以继续替换或优化真实财经新闻源。",
        },
      ];
    }

    let summary = "";

    try {
      console.log("开始生成 AI 速读...");

      const prompt = `
你是一个财经新闻速读助手。

请根据下面的金价数据和 3 条新闻，生成中文速读。

要求：
1. 用普通人能听懂的话解释。
2. 不要直接说“建议买入”或“建议卖出”。
3. 不要承诺未来一定上涨或下跌。
4. 语气专业但不要太复杂。
5. 输出结构必须包括：
- 今日金价概况
- 新闻速读
- 可能影响金价的因素
- 风险提示

金价数据：
${JSON.stringify(gold, null, 2)}

新闻：
${JSON.stringify(news, null, 2)}
`;

      const aiResponse = await openai.responses.create({
        model: process.env.OPENAI_MODEL || "gpt-4.1-mini",
        input: prompt,
      });

      summary = aiResponse.output_text || "AI 没有返回内容。";

      console.log("AI 速读生成成功");
    } catch (aiError) {
      console.error("AI 速读生成失败，使用备用速读：", aiError.response?.data || aiError.message);

      summary = `
- 今日金价概况
当前 XAU/USD 金价为 ${gold.price} 美元/盎司。金价数据已经成功获取。

- 新闻速读
新闻接口暂时超时，因此当前使用备用新闻内容。后续可以继续接入真实新闻源。

- 可能影响金价的因素
黄金价格通常会受到美元走势、美国利率预期、通胀数据、地缘政治风险和市场避险情绪影响。

- 风险提示
以上内容只用于项目演示和信息速读，不构成投资建议。真实投资需要结合更多市场数据和个人风险承受能力。
`;
    }

    res.json({
      updatedAt: new Date().toISOString(),
      gold: {
        price: gold.price,
        currency: gold.currency || "USD",
        metal: gold.metal || "XAU",
        bid: gold.bid,
        ask: gold.ask,
        change: gold.ch,
        changePercent: gold.chp,
        timestamp: gold.timestamp,
      },
      news,
      summary,
    });
  } catch (error) {
    console.error("接口错误：", error.response?.data || error.message);

    res.status(500).json({
      error: "后端接口运行失败",
      details: error.response?.data || error.message,
    });
  }
});

app.listen(PORT, () => {
  console.log(`后端已启动：http://localhost:${PORT}`);
});