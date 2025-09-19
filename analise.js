const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, 'daily_email_data.json');

// --- FUNÇÕES DE UTILIDADE ---
function getCurrentTime() {
  const now = new Date();
  return {
    hour: now.getHours(),
    minute: now.getMinutes(),
    timestamp: now.toISOString(),
    dateStr: now.toISOString().split('T')[0] // YYYY-MM-DD
  };
}

function calculatePercentageChange(oldValue, newValue) {
  if (oldValue === 0) {
    return newValue > 0 ? Infinity : 0;
  }
  return ((newValue - oldValue) / oldValue) * 100;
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

// --- ANÁLISE DE VARIAÇÕES HORÁRIAS ---
async function analyzeHourlyVariations() {
  console.log('🚀 INICIANDO ANÁLISE DE VARIAÇÕES HORÁRIAS...\n');

  const data = await loadData();
  const collections = Object.values(data.collections);

  if (collections.length === 0) {
    console.log('⚠️  Nenhuma coleta de dados encontrada para análise.');
    return;
  }

  const currentTime = getCurrentTime();
  console.log(`🕐 Análise executada em: ${formatTime(currentTime.timestamp)}`);
  console.log(`📅 Data atual: ${currentTime.dateStr}`);
  console.log(`⏰ Hora atual: ${currentTime.hour}:${currentTime.minute.toString().padStart(2, '0')}\n`);

  // --- IDENTIFICAR COLETAS POR ORDEM CRONOLÓGICA ---
  // Ordenar coletas por timestamp (mais recente primeiro)
  const sortedCollections = [...collections].sort((a, b) => 
    new Date(b.timestamp) - new Date(a.timestamp)
  );

  // --- DEFINIR HORAS RELATIVAS ---
  // Hora 0: Coleta mais recente
  // Hora -1: Coleta de 1 posição atrás
  // Hora -3: Coleta de 3 posições atrás
  
  const hour0 = sortedCollections[0];           // Mais recente
  const hourMinus1 = sortedCollections[1];      // 1 posição atrás
  const hourMinus3 = sortedCollections[3];      // 3 posições atrás

  console.log(`📊 Coletas encontradas: ${collections.length}`);
  console.log(`🎯 Hora 0 (atual): ${hour0 ? '✅ Encontrada' : '❌ Não encontrada'}`);
  console.log(`🎯 Hora -1: ${hourMinus1 ? '✅ Encontrada' : '❌ Não encontrada'}`);
  console.log(`🎯 Hora -3: ${hourMinus3 ? '✅ Encontrada' : '❌ Não encontrada'}`);

  if (!hour0 || !hourMinus1 || !hourMinus3) {
    console.log('⚠️  Necessário pelo menos 4 coletas para análise (Hora 0, Hora -1, Hora -3).');
    console.log(`📊 Coletas disponíveis: ${collections.length}`);
    if (collections.length < 4) {
      console.log('💡 Execute mais coletas para ter dados suficientes para análise.');
    }
    return;
  }

  console.log(`\n📊 COMPARAÇÃO DE DADOS:`);
  console.log(`   🕐 Hora -3 (${formatTime(hourMinus3.timestamp)}): ${hourMinus3.summary.totalEmailVisitors.toLocaleString()} email`);
  console.log(`   🕐 Hora -1 (${formatTime(hourMinus1.timestamp)}): ${hourMinus1.summary.totalEmailVisitors.toLocaleString()} email`);
  console.log(`   🕐 Hora 0 (${formatTime(hour0.timestamp)}): ${hour0.summary.totalEmailVisitors.toLocaleString()} email`);

  // --- CALCULAR VARIAÇÕES GERAIS (HORA -3 vs HORA 0) ---
  const totalEmailChangeMinus3 = calculatePercentageChange(
    hourMinus3.summary.totalEmailVisitors,
    hour0.summary.totalEmailVisitors
  );
  const totalEmailDiffMinus3 = hour0.summary.totalEmailVisitors - hourMinus3.summary.totalEmailVisitors;

  // --- CALCULAR VARIAÇÕES GERAIS (HORA -1 vs HORA 0) ---
  const totalEmailChangeMinus1 = calculatePercentageChange(
    hourMinus1.summary.totalEmailVisitors,
    hour0.summary.totalEmailVisitors
  );
  const totalEmailDiffMinus1 = hour0.summary.totalEmailVisitors - hourMinus1.summary.totalEmailVisitors;

  const totalVisitorsChangeMinus3 = calculatePercentageChange(
    hourMinus3.summary.totalVisitors,
    hour0.summary.totalVisitors
  );
  const totalVisitorsDiffMinus3 = hour0.summary.totalVisitors - hourMinus3.summary.totalVisitors;

  const totalVisitorsChangeMinus1 = calculatePercentageChange(
    hourMinus1.summary.totalVisitors,
    hour0.summary.totalVisitors
  );
  const totalVisitorsDiffMinus1 = hour0.summary.totalVisitors - hourMinus1.summary.totalVisitors;

  console.log(`\n📈 VARIAÇÕES GERAIS:`);
  console.log(`   📧 Email (Hora -3 vs Hora 0): ${totalEmailChangeMinus3 >= 0 ? '📈' : '📉'} ${totalEmailChangeMinus3.toFixed(1)}% (${totalEmailDiffMinus3 >= 0 ? '+' : ''}${totalEmailDiffMinus3.toLocaleString()})`);
  console.log(`   📧 Email (Hora -1 vs Hora 0): ${totalEmailChangeMinus1 >= 0 ? '📈' : '📉'} ${totalEmailChangeMinus1.toFixed(1)}% (${totalEmailDiffMinus1 >= 0 ? '+' : ''}${totalEmailDiffMinus1.toLocaleString()})`);
  console.log(`   👥 Total (Hora -3 vs Hora 0): ${totalVisitorsChangeMinus3 >= 0 ? '📈' : '📉'} ${totalVisitorsChangeMinus3.toFixed(1)}% (${totalVisitorsDiffMinus3 >= 0 ? '+' : ''}${totalVisitorsDiffMinus3.toLocaleString()})`);
  console.log(`   👥 Total (Hora -1 vs Hora 0): ${totalVisitorsChangeMinus1 >= 0 ? '📈' : '📉'} ${totalVisitorsChangeMinus1.toFixed(1)}% (${totalVisitorsDiffMinus1 >= 0 ? '+' : ''}${totalVisitorsDiffMinus1.toLocaleString()})`);

  // --- ANÁLISE POR SITE ---
  console.log(`\n🌐 ANÁLISE POR SITE:`);
  const siteVariations = [];

  for (const siteId in hour0.sites) {
    const currentSiteData = hour0.sites[siteId];
    const hourMinus1SiteData = hourMinus1.sites[siteId];
    const hourMinus3SiteData = hourMinus3.sites[siteId];

    if (currentSiteData && hourMinus1SiteData && hourMinus3SiteData && 
        !currentSiteData.error && !hourMinus1SiteData.error && !hourMinus3SiteData.error) {
      
      // Variação Hora -3 vs Hora 0
      const emailChangeMinus3 = calculatePercentageChange(
        hourMinus3SiteData.emailVisitors,
        currentSiteData.emailVisitors
      );
      const emailDiffMinus3 = currentSiteData.emailVisitors - hourMinus3SiteData.emailVisitors;

      // Variação Hora -1 vs Hora 0
      const emailChangeMinus1 = calculatePercentageChange(
        hourMinus1SiteData.emailVisitors,
        currentSiteData.emailVisitors
      );
      const emailDiffMinus1 = currentSiteData.emailVisitors - hourMinus1SiteData.emailVisitors;

      // Usar a variação mais significativa para ranking
      const maxEmailChange = Math.abs(emailChangeMinus3) > Math.abs(emailChangeMinus1) ? emailChangeMinus3 : emailChangeMinus1;
      const maxEmailDiff = Math.abs(emailChangeMinus3) > Math.abs(emailChangeMinus1) ? emailDiffMinus3 : emailDiffMinus1;

      siteVariations.push({
        siteId,
        emailChangeMinus3,
        emailDiffMinus3,
        emailChangeMinus1,
        emailDiffMinus1,
        maxEmailChange,
        maxEmailDiff,
        currentEmailVisitors: currentSiteData.emailVisitors,
        hourMinus1EmailVisitors: hourMinus1SiteData.emailVisitors,
        hourMinus3EmailVisitors: hourMinus3SiteData.emailVisitors,
        currentEmailPercentage: currentSiteData.emailPercentage,
        hourMinus1EmailPercentage: hourMinus1SiteData.emailPercentage,
        hourMinus3EmailPercentage: hourMinus3SiteData.emailPercentage
      });
    }
  }

  // --- RANKING POR VARIAÇÃO DE EMAIL ---
  const sortedByEmailVariation = [...siteVariations].sort((a, b) => b.maxEmailChange - a.maxEmailChange);
  
  console.log(`\n📧 TOP 15 SITES COM MAIOR VARIAÇÃO DE EMAIL:`);
  sortedByEmailVariation.slice(0, 15).forEach((site, index) => {
    const trendIcon = site.maxEmailChange >= 0 ? '📈' : '📉';
    const comparisonType = Math.abs(site.emailChangeMinus3) > Math.abs(site.emailChangeMinus1) ? 'Hora -3 vs Hora 0' : 'Hora -1 vs Hora 0';
    console.log(`   ${index + 1}. ${site.siteId}: ${trendIcon} ${site.maxEmailChange.toFixed(1)}% ${site.maxEmailChange >= 0 ? 'crescimento' : 'queda'} (${comparisonType})`);
    console.log(`      📧 ${site.hourMinus3EmailVisitors.toLocaleString()} → ${site.currentEmailVisitors.toLocaleString()} (Hora -3 vs 0)`);
    console.log(`      📧 ${site.hourMinus1EmailVisitors.toLocaleString()} → ${site.currentEmailVisitors.toLocaleString()} (Hora -1 vs 0)`);
  });

  // --- RANKING POR VOLUME DE EMAIL ---
  const sortedByEmailVolume = [...siteVariations].sort((a, b) => b.currentEmailVisitors - a.currentEmailVisitors);
  
  console.log(`\n📊 TOP 15 SITES COM MAIOR VOLUME DE EMAIL:`);
  sortedByEmailVolume.slice(0, 15).forEach((site, index) => {
    const trendIcon = site.maxEmailChange >= 0 ? '📈' : '📉';
    console.log(`   ${index + 1}. ${site.siteId}: ${site.currentEmailVisitors.toLocaleString()} email`);
    console.log(`      ${trendIcon} ${site.maxEmailChange.toFixed(1)}% (${site.maxEmailDiff >= 0 ? '+' : ''}${site.maxEmailDiff.toLocaleString()})`);
    console.log(`      📊 ${site.currentEmailPercentage.toFixed(1)}% do total`);
  });

  // --- SITES COM MAIOR CRESCIMENTO ---
  const growingSites = siteVariations.filter(site => site.maxEmailChange > 0);
  console.log(`\n🚀 SITES COM CRESCIMENTO DE EMAIL: ${growingSites.length}`);
  
  if (growingSites.length > 0) {
    const topGrowth = growingSites.sort((a, b) => b.maxEmailChange - a.maxEmailChange).slice(0, 10);
    topGrowth.forEach((site, index) => {
      console.log(`   ${index + 1}. ${site.siteId}: 📈 +${site.maxEmailChange.toFixed(1)}% (+${site.maxEmailDiff.toLocaleString()} email)`);
    });
  }

  // --- SITES COM QUEDA ---
  const decliningSites = siteVariations.filter(site => site.maxEmailChange < 0);
  console.log(`\n📉 SITES COM QUEDA DE EMAIL: ${decliningSites.length}`);
  
  if (decliningSites.length > 0) {
    const topDecline = decliningSites.sort((a, b) => a.maxEmailChange - b.maxEmailChange).slice(0, 10);
    topDecline.forEach((site, index) => {
      console.log(`   ${index + 1}. ${site.siteId}: 📉 ${site.maxEmailChange.toFixed(1)}% (${site.maxEmailDiff.toLocaleString()} email)`);
    });
  }

  // --- RESUMO EXECUTIVO ---
  console.log(`\n📋 RESUMO EXECUTIVO:`);
  console.log(`   📊 Período analisado: ${formatTime(hourMinus3.timestamp)} → ${formatTime(hour0.timestamp)}`);
  console.log(`   📧 Variação email (Hora -3 vs 0): ${totalEmailChangeMinus3 >= 0 ? '📈' : '📉'} ${totalEmailChangeMinus3.toFixed(1)}% (${totalEmailDiffMinus3 >= 0 ? '+' : ''}${totalEmailDiffMinus3.toLocaleString()})`);
  console.log(`   📧 Variação email (Hora -1 vs 0): ${totalEmailChangeMinus1 >= 0 ? '📈' : '📉'} ${totalEmailChangeMinus1.toFixed(1)}% (${totalEmailDiffMinus1 >= 0 ? '+' : ''}${totalEmailDiffMinus1.toLocaleString()})`);
  console.log(`   👥 Variação total (Hora -3 vs 0): ${totalVisitorsChangeMinus3 >= 0 ? '📈' : '📉'} ${totalVisitorsChangeMinus3.toFixed(1)}% (${totalVisitorsDiffMinus3 >= 0 ? '+' : ''}${totalVisitorsDiffMinus3.toLocaleString()})`);
  console.log(`   👥 Variação total (Hora -1 vs 0): ${totalVisitorsChangeMinus1 >= 0 ? '📈' : '📉'} ${totalVisitorsChangeMinus1.toFixed(1)}% (${totalVisitorsDiffMinus1 >= 0 ? '+' : ''}${totalVisitorsDiffMinus1.toLocaleString()})`);
  console.log(`   🚀 Sites com crescimento: ${growingSites.length}`);
  console.log(`   📉 Sites com queda: ${decliningSites.length}`);
  console.log(`   📊 Sites analisados: ${siteVariations.length}`);

  // --- ANÁLISE DETALHADA DOS TOP 3 ---
  console.log(`\n🔍 ANÁLISE DETALHADA DOS TOP 3 (VARIAÇÃO DE EMAIL):`);
  sortedByEmailVariation.slice(0, 3).forEach((site, index) => {
    console.log(`\n${index + 1}. ${site.siteId}:`);
    console.log(`   📊 Variação máxima: ${site.maxEmailChange >= 0 ? '📈' : '📉'} ${site.maxEmailChange.toFixed(1)}%`);
    console.log(`   📧 Email (Hora -3 → Hora 0): ${site.hourMinus3EmailVisitors.toLocaleString()} → ${site.currentEmailVisitors.toLocaleString()} (${site.emailDiffMinus3 >= 0 ? '+' : ''}${site.emailDiffMinus3.toLocaleString()})`);
    console.log(`   📧 Email (Hora -1 → Hora 0): ${site.hourMinus1EmailVisitors.toLocaleString()} → ${site.currentEmailVisitors.toLocaleString()} (${site.emailDiffMinus1 >= 0 ? '+' : ''}${site.emailDiffMinus1.toLocaleString()})`);
    console.log(`   📊 % Email atual: ${site.currentEmailPercentage.toFixed(1)}%`);
    
    // Mostrar histórico das 3 coletas
    console.log(`   📈 Histórico das coletas:`);
    console.log(`      1. Hora -3 (${formatTime(hourMinus3.timestamp)}): ${site.hourMinus3EmailVisitors.toLocaleString()} email (${site.hourMinus3EmailPercentage.toFixed(1)}%)`);
    console.log(`      2. Hora -1 (${formatTime(hourMinus1.timestamp)}): ${site.hourMinus1EmailVisitors.toLocaleString()} email (${site.hourMinus1EmailPercentage.toFixed(1)}%)`);
    console.log(`      3. Hora 0 (${formatTime(hour0.timestamp)}): ${site.currentEmailVisitors.toLocaleString()} email (${site.currentEmailPercentage.toFixed(1)}%)`);
  });

  console.log(`\n✅ ANÁLISE DE VARIAÇÕES HORÁRIAS CONCLUÍDA!`);
  console.log(`🎯 Dados comparados: Hora -3 vs Hora 0 e Hora -1 vs Hora 0`);
  console.log(`📊 ${siteVariations.length} sites analisados com sucesso\n`);
}

// --- EXECUTAR ANÁLISE ---
analyzeHourlyVariations().catch(console.error);
