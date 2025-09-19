const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'daily_email_data.json');

// --- CONFIGURAÇÃO ---
const DISCORD_WEBHOOK_URL = process.env.DISCORD_WEBHOOK_URL || 'YOUR_DISCORD_WEBHOOK_URL';

// --- FUNÇÕES DE UTILIDADE ---
function getCurrentTime() {
  const now = new Date();
  return {
    hour: now.getHours(),
    minute: now.getMinutes(),
    timestamp: now.toISOString(),
    dateStr: now.toISOString().split('T')[0]
  };
}

function formatTime(timestamp) {
  return new Date(timestamp).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    hour: '2-digit',
    minute: '2-digit',
    day: '2-digit',
    month: '2-digit'
  });
}

function calculatePercentageChange(oldValue, newValue) {
  if (oldValue === 0) {
    return newValue > 0 ? Infinity : 0;
  }
  return ((newValue - oldValue) / oldValue) * 100;
}

// --- CARREGAR DADOS ---
async function loadData() {
  if (fs.existsSync(DATA_FILE)) {
    const data = await fs.promises.readFile(DATA_FILE, 'utf8');
    return JSON.parse(data);
  }
  return {
    metadata: {},
    collections: {}
  };
}

// --- ENVIAR MENSAGEM PARA DISCORD ---
async function sendToDiscord(content) {
  if (!DISCORD_WEBHOOK_URL || DISCORD_WEBHOOK_URL === 'YOUR_DISCORD_WEBHOOK_URL') {
    console.log('⚠️  Discord webhook não configurado. Configure DISCORD_WEBHOOK_URL');
    return false;
  }

  try {
    const axios = require('axios');
    
    const payload = {
      content: content,
      username: '📊 Plausible Analytics Bot',
      avatar_url: 'https://plausible.io/static/favicon.png'
    };

    const response = await axios.post(DISCORD_WEBHOOK_URL, payload, {
      headers: {
        'Content-Type': 'application/json'
      },
      timeout: 10000
    });

    if (response.status === 204) {
      console.log('✅ Relatório enviado para Discord com sucesso!');
      return true;
    } else {
      console.log('❌ Erro ao enviar para Discord:', response.status);
      return false;
    }
  } catch (error) {
    console.log('❌ Erro ao enviar para Discord:', error.message);
    return false;
  }
}

// --- GERAR RELATÓRIO PARA DISCORD ---
async function generateDiscordReport() {
  console.log('📊 GERANDO RELATÓRIO PARA DISCORD...\n');

  const data = await loadData();
  const collections = Object.values(data.collections);

  if (collections.length === 0) {
    const message = `⚠️ **Nenhuma coleta de dados encontrada**\n\nExecute a coleta primeiro!`;
    await sendToDiscord(message);
    return;
  }

  const currentTime = getCurrentTime();
  
  // --- FILTRAR COLETAS DAS ÚLTIMAS 24 HORAS ---
  const twentyFourHoursAgo = new Date(Date.now() - (24 * 60 * 60 * 1000));
  const recentCollections = collections.filter(col => 
    new Date(col.timestamp) >= twentyFourHoursAgo
  ).sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));

  if (recentCollections.length < 2) {
    const message = `⚠️ **Análise de Variações Horárias**\n\nNecessário pelo menos 2 coletas nas últimas 24 horas para análise.\n\n**Coletas encontradas:** ${recentCollections.length}`;
    await sendToDiscord(message);
    return;
  }

  // --- IDENTIFICAR HORA -3 E HORA -1 ---
  const hourMinus3 = recentCollections[0];
  const hourMinus1 = recentCollections[recentCollections.length - 1];

  // --- CALCULAR VARIAÇÕES GERAIS ---
  const totalEmailChange = calculatePercentageChange(
    hourMinus3.summary.totalEmailVisitors,
    hourMinus1.summary.totalEmailVisitors
  );
  const totalEmailDiff = hourMinus1.summary.totalEmailVisitors - hourMinus3.summary.totalEmailVisitors;

  // --- ANÁLISE POR SITE ---
  const siteVariations = [];
  for (const siteId in hourMinus1.sites) {
    const currentSiteData = hourMinus1.sites[siteId];
    const previousSiteData = hourMinus3.sites[siteId];

    if (currentSiteData && previousSiteData && !currentSiteData.error && !previousSiteData.error) {
      const emailChange = calculatePercentageChange(
        previousSiteData.emailVisitors,
        currentSiteData.emailVisitors
      );
      const emailDiff = currentSiteData.emailVisitors - previousSiteData.emailVisitors;

      siteVariations.push({
        siteId,
        emailChange,
        emailDiff,
        currentEmailVisitors: currentSiteData.emailVisitors,
        previousEmailVisitors: previousSiteData.emailVisitors
      });
    }
  }

  // --- RANKING POR VARIAÇÃO ---
  const sortedByVariation = [...siteVariations].sort((a, b) => b.emailChange - a.emailChange);
  const topGrowth = sortedByVariation.filter(site => site.emailChange > 0);
  const decliningSites = sortedByVariation.filter(site => site.emailChange < 0);

  // --- GERAR MENSAGEM ---
  const trendIcon = totalEmailChange >= 0 ? '📈' : '📉';
  const changeText = totalEmailChange >= 0 ? 'crescimento' : 'queda';

  let message = `## 📊 **Relatório de Variações Horárias**\n\n`;
  message += `**🕐 Análise executada:** ${formatTime(currentTime.timestamp)}\n`;
  message += `**📅 Data:** ${currentTime.dateStr}\n\n`;

  message += `### 📈 **Comparação de Dados**\n`;
  message += `**Hora -3:** ${formatTime(hourMinus3.timestamp)} → **${hourMinus3.summary.totalEmailVisitors.toLocaleString()}** email\n`;
  message += `**Hora -1:** ${formatTime(hourMinus1.timestamp)} → **${hourMinus1.summary.totalEmailVisitors.toLocaleString()}** email\n\n`;

  message += `### 📊 **Variações Gerais**\n`;
  message += `${trendIcon} **Email:** ${totalEmailChange.toFixed(1)}% ${changeText} (**${totalEmailDiff >= 0 ? '+' : ''}${totalEmailDiff.toLocaleString()}**)\n\n`;

  message += `### 🏆 **Top 10 Maiores Crescimentos**\n`;
  topGrowth.slice(0, 10).forEach((site, index) => {
    message += `${index + 1}. **${site.siteId}**: 📈 +${site.emailChange.toFixed(1)}% (+${site.emailDiff.toLocaleString()} email)\n`;
  });

  if (decliningSites.length > 0) {
    message += `\n### 📉 **Sites com Queda**\n`;
    message += `**Total:** ${decliningSites.length} sites\n`;
    if (decliningSites.length <= 5) {
      decliningSites.forEach((site, index) => {
        message += `${index + 1}. **${site.siteId}**: 📉 ${site.emailChange.toFixed(1)}% (${site.emailDiff.toLocaleString()} email)\n`;
      });
    } else {
      decliningSites.slice(0, 3).forEach((site, index) => {
        message += `${index + 1}. **${site.siteId}**: 📉 ${site.emailChange.toFixed(1)}% (${site.emailDiff.toLocaleString()} email)\n`;
      });
      message += `... e mais ${decliningSites.length - 3} sites\n`;
    }
  }

  message += `\n### 📋 **Resumo Executivo**\n`;
  message += `• **Período:** ${formatTime(hourMinus3.timestamp)} → ${formatTime(hourMinus1.timestamp)}\n`;
  message += `• **Variação total:** ${trendIcon} ${totalEmailChange.toFixed(1)}% (${totalEmailDiff >= 0 ? '+' : ''}${totalEmailDiff.toLocaleString()} email)\n`;
  message += `• **Sites com crescimento:** ${topGrowth.length}\n`;
  message += `• **Sites com queda:** ${decliningSites.length}\n`;
  message += `• **Sites analisados:** ${siteVariations.length}\n\n`;

  message += `---\n`;
  message += `🤖 **Relatório gerado automaticamente pelo Plausible Analytics Bot**`;

  // --- ENVIAR PARA DISCORD ---
  await sendToDiscord(message);
}

// --- EXECUTAR SE CHAMADO DIRETAMENTE ---
if (require.main === module) {
  generateDiscordReport().catch(console.error);
}

module.exports = { generateDiscordReport, sendToDiscord };
