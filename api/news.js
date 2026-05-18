const feeds = [
  { category: '今日必看', query: '中国 OR 美国 OR 国际 OR 政策 OR 突发 OR 重大 when:1d' },
  { category: '科技AI', query: '人工智能 OR OpenAI OR Gemini OR Sora OR Runway OR 英伟达 OR 华为 AI when:1d' },
  { category: '政治国际', query: '美国 中国 外交 OR 中东 冲突 OR 俄乌 OR 台湾 OR 关税 when:1d' },
  { category: 'A股经济', query: 'A股 OR 上证指数 OR 人民币 OR 央行 OR 美联储 OR 财报 OR 板块 when:1d' },
  { category: '影视AI行业', query: '短视频 OR AI视频 OR 数字人 OR 影视行业 OR 剪辑 OR 广告营销 when:1d' },
  { category: '生活风险', query: '南京 OR 上海 OR 杭州 OR 天气 OR 交通 OR 食品安全 OR 消费提醒 when:1d' }
];
function rssUrl(query){ return 'https://news.google.com/rss/search?q=' + encodeURIComponent(query) + '&hl=zh-CN&gl=CN&ceid=CN:zh-Hans'; }
function cleanText(input=''){
  return String(input).replace(/<!\[CDATA\[/g,'').replace(/\]\]>/g,'').replace(/<[^>]*>/g,' ').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim();
}
function tag(block, name){ const m = block.match(new RegExp('<'+name+'(?:\\s[^>]*)?>([\\s\\S]*?)<\\/'+name+'>','i')); return m ? cleanText(m[1]) : ''; }
function attrSource(block){ const m = block.match(/<source[^>]*>([\s\S]*?)<\/source>/i); return m ? cleanText(m[1]) : 'Google News'; }
function scoreNews(title, summary, category){
  const text = title + ' ' + summary; let score = 50;
  ['突发','重磅','重大','宣布','监管','政策','利率','央行','美联储','关税','战争','冲突','制裁','暴跌','大涨','财报','AI','人工智能','英伟达','OpenAI','华为','A股','人民币'].forEach(k=>{ if(text.includes(k)) score += 7; });
  ['发布','上线','合作','收购','投资','预警','风险','调整','会议','指数','票房','影视','短视频','数字人'].forEach(k=>{ if(text.includes(k)) score += 4; });
  if(category==='今日必看') score += 8; if(category==='A股经济') score += 6; if(category==='科技AI') score += 5;
  return Math.max(1, Math.min(100, score));
}
function hasAny(text, keys){ return keys.some(k=>text.includes(k)); }
function getWhy(title, category){
  if(hasAny(title,['A股','上证','央行','美联储','人民币','财报'])) return '可能影响市场情绪、板块轮动和你的盘中判断。';
  if(hasAny(title,['AI','人工智能','OpenAI','Gemini','Sora','Runway','英伟达'])) return '可能影响你的视频创作、AI工具选择和商业服务升级方向。';
  if(hasAny(title,['关税','制裁','中东','俄乌','台湾','美国','外交'])) return '属于外部变量，可能传导到汇率、能源、军工、出口和资本市场。';
  if(category==='影视AI行业') return '与你的影视、短视频、AI漫剧、数字人业务相关，可能形成新产品或获客话术。';
  if(category==='生活风险') return '涉及出行、安全、天气、消费或本地风险，适合提前避坑。';
  return '属于今日信息环境中的高相关消息，值得知道但不必过度反应。';
}
function getImpact(title, category){
  if(hasAny(title,['美联储','利率','美元','人民币'])) return '重点观察人民币、北向资金、黄金、银行、地产和高股息方向。';
  if(hasAny(title,['AI','英伟达','OpenAI','华为'])) return '重点关注算力、模型应用、AI视频、端侧AI和内容生产效率。';
  if(hasAny(title,['中东','战争','冲突','制裁'])) return '重点关注油气、航运、军工、黄金和避险情绪。';
  if(category==='影视AI行业') return '可能影响你的报价体系、作品集包装、BOSS获客话术和AI视频服务组合。';
  if(category==='生活风险') return '主要影响当天行程安排、拍摄执行、交通和个人安全。';
  return '短期影响取决于后续发酵程度，先纳入观察清单。';
}
function getAction(title, category){
  if(category==='A股经济') return '开盘前看相关板块是否高开；只把它作为题材线索，不直接追高。';
  if(category==='科技AI') return '记录是否能变成新服务：AI视频、数字人、自动剪辑、客户汇报素材。';
  if(category==='政治国际') return '观察是否影响能源、黄金、军工、出口链；避免只看标题做交易。';
  if(category==='影视AI行业') return '可提炼成朋友圈/BOSS直聘获客内容，包装成“行业变化+解决方案”。';
  if(category==='生活风险') return '今天外出、拍摄、通勤前再确认一次本地天气和交通。';
  return '先收藏，晚间复盘是否有持续发酵。';
}
async function fetchFeed(feed){
  const res = await fetch(rssUrl(feed.query), { headers: { 'User-Agent': 'DailyNewsAgent/1.0' } });
  if(!res.ok) return [];
  const xml = await res.text();
  const blocks = xml.match(/<item>[\s\S]*?<\/item>/gi) || [];
  return blocks.slice(0,8).map((block, i)=>{
    const title = tag(block,'title'); const link = tag(block,'link'); if(!title || !link) return null;
    const pubDate = tag(block,'pubDate'); const summary = cleanText(tag(block,'description')).slice(0,160);
    const importance = scoreNews(title, summary, feed.category);
    return { id: Buffer.from(title + link).toString('base64url').slice(0,22), title, link, source: attrSource(block), publishedAt: pubDate ? new Date(pubDate).toISOString() : new Date().toISOString(), category: feed.category, importance, summary: summary || '暂无摘要，建议点开原文查看完整信息。', why: getWhy(title, feed.category), impact: getImpact(title, feed.category), action: getAction(title, feed.category) };
  }).filter(Boolean);
}
module.exports = async (req, res) => {
  try{
    const settled = await Promise.allSettled(feeds.map(fetchFeed));
    const all = settled.flatMap(r => r.status === 'fulfilled' ? r.value : []);
    const map = new Map();
    all.forEach(item => { const key = item.title.replace(/\s+/g,'').slice(0,42); if(!map.has(key) || map.get(key).importance < item.importance) map.set(key,item); });
    const items = Array.from(map.values()).sort((a,b)=>b.importance-a.importance || new Date(b.publishedAt)-new Date(a.publishedAt)).slice(0,30);
    const top = items.slice(0,5);
    res.setHeader('Cache-Control','s-maxage=600, stale-while-revalidate=300');
    res.status(200).json({ refreshedAt: new Date().toISOString(), briefing: top.length ? `今日优先看 ${top.length} 条：${top.map(i=>i.title.replace(/ - .+$/,'')).join('；')}` : '暂时没有抓取到新闻，请稍后刷新。', items });
  }catch(e){
    res.status(500).json({ refreshedAt: new Date().toISOString(), briefing:'新闻抓取失败，请稍后重试。', error: e.message || 'unknown error', items: [] });
  }
};
