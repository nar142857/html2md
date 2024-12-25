const express = require('express');
const cors = require('cors');
const { convertUrlToMd } = require('./index');

const app = express();
const port = process.env.PORT || 7001;

// 中间件
app.use(cors());
app.use(express.json());

// 路由
app.post('/convert', async (req, res) => {
    try {
        const { url } = req.body;
        
        if (!url) {
            return res.status(400).json({ error: '请提供URL' });
        }

        const markdown = await convertUrlToMd(url);
        res.json({ markdown });
    } catch (error) {
        console.error('转换错误:', error);
        res.status(500).json({ error: error.message });
    }
});

// 启动服务器
app.listen(port, () => {
    console.log(`服务器运行在 http://localhost:${port}`);
}); 