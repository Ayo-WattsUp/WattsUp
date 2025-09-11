const express = require('express');
const axios = require('axios');
const router = express.Router();

// OAuth 로그인 시작
router.get('/login', (req, res) => {
  const authUrl = `https://api.smartthings.com/oauth/authorize?` +
    `client_id=${process.env.SMARTTHINGS_CLIENT_ID}&` +
    `response_type=code&` +
    `redirect_uri=${encodeURIComponent(process.env.OAUTH_REDIRECT_URI)}&` +
    `scope=r:devices:* x:devices:*`;
  
  res.redirect(authUrl);
});

// OAuth 콜백 처리
router.get('/callback', async (req, res) => {
  const { code, state } = req.query;
  
  if (!code) {
    return res.status(400).json({ error: 'Authorization code not provided' });
  }
  
  try {
    // 액세스 토큰 교환
    const tokenResponse = await axios.post('https://api.smartthings.com/oauth/token', {
      grant_type: 'authorization_code',
      code: code,
      client_id: process.env.SMARTTHINGS_CLIENT_ID,
      client_secret: process.env.SMARTTHINGS_CLIENT_SECRET,
      redirect_uri: process.env.OAUTH_REDIRECT_URI
    }, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    
    const { access_token, refresh_token, expires_in } = tokenResponse.data;
    
    // 토큰을 클라이언트에게 반환 (실제 구현에서는 안전한 저장소에 저장)
    res.json({
      access_token,
      refresh_token,
      expires_in,
      token_type: 'Bearer'
    });
  } catch (error) {
    console.error('OAuth 토큰 교환 오류:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to exchange authorization code' });
  }
});

// 토큰 갱신
router.post('/refresh', async (req, res) => {
  const { refresh_token } = req.body;
  
  if (!refresh_token) {
    return res.status(400).json({ error: 'Refresh token required' });
  }
  
  try {
    const tokenResponse = await axios.post('https://api.smartthings.com/oauth/token', {
      grant_type: 'refresh_token',
      refresh_token: refresh_token,
      client_id: process.env.SMARTTHINGS_CLIENT_ID,
      client_secret: process.env.SMARTTHINGS_CLIENT_SECRET
    });
    
    res.json(tokenResponse.data);
  } catch (error) {
    console.error('토큰 갱신 오류:', error.response?.data || error.message);
    res.status(500).json({ error: 'Failed to refresh token' });
  }
});

module.exports = router;
