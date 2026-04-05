const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const app = express();

// 首页 - 视频列表
async function fetchVideos() {
  const url = 'https://airavsuper0.net/';
  const { data } = await axios.get(url, {
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });

  const $ = cheerio.load(data);
  const videos = [];

  $('.oneVideo').each((i, elem) => {
    const h5 = $(elem).find('h5').first();
    const text = h5.text().trim();
    
    const [id, ...titleParts] = text.split('\u00a0');
    const title = titleParts.join('\u00a0').trim();

    if (id && title) {
      const viewsText = $(elem).find('.oneVideo-fotter p:first-child').text().trim();
      const viewsMatch = viewsText.match(/(\d+)/);
      const views = viewsMatch ? viewsMatch[1] : '';

      videos.push({
        vod_id: id,
        vod_name: title,
        vod_remarks: views ? views + ' views' : ''
      });
    }
  });

  return videos;
}

// 详情页 - 提取播放器嵌入地址
async function fetchVideoDetail(hid) {
  // 直接返回 iframe 嵌入地址（最简单且稳定）
  // 格式: /embedded?hid=xxx
  return {
    vod_id: hid,
    vod_name: '', // 可选
    play_url: `https://airavsuper0.net/embedded?hid=${encodeURIComponent(hid)}`
  };
}

// 搜索 - 根据关键词过滤
function searchVideos(videos, keyword) {
  if (!keyword) return videos;
  const lowerKw = keyword.toLowerCase();
  return videos.filter(v => 
    v.vod_name.toLowerCase().includes(lowerKw) || 
    v.vod_id.toLowerCase().includes(lowerKw)
  );
}

// 主路由
app.get('/', async (req, res) => {
  try {
    const videos = await fetchVideos();
    const type = req.query.type || 'home';
    
    // 首页推荐
    if (type === 'home' || !type) {
      return res.json({
        class: [],
        list: videos.slice(0, 12)
      });
    }

    // 搜索 - /?type=search&wd=关键词 或 /?type=search&kw=
    if (type === 'search') {
      const kw = req.query.kw || req.query.wd || '';
      const results = searchVideos(videos, kw);
      return res.json({ list: results.slice(0, 30) });
    }

    // 详情 - /?type=detail&id=xxx
    if (type === 'detail') {
      const hid = req.query.id || req.query.hid;
      if (!hid) {
        return res.status(400).json({ error: 'Missing video id' });
      }
      const detail = await fetchVideoDetail(hid);
      return res.json(detail);
    }

    // 其他类型
    res.json({ list: videos.slice(0, 20) });

  } catch (error) {
    console.error('Error:', error.message);
    res.status(500).json({ error: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`csp spider started on http://localhost:${PORT}`));
