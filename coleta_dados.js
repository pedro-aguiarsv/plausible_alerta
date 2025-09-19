const axios = require('axios');
const fs = require('fs');
const path = require('path');

// --- CONFIGURAÇÃO ---
const API_TOKEN = 'xuyVlil0Aag8T-tAdEbX55SbQfHCTLN9OmgV5sx8CpMjet5Xjv0zCo1PCbEXcAlg'; 
const BASE_URL = 'https://wearenalytics.com';

// Formato de autenticação
const AUTH_HEADER = {
  'Authorization': `Bearer ${API_TOKEN}`
};

// --- LISTA DE SITES PARA ANÁLISE ---
const MONITORED_SITES = [
  'agenteviaja.com',
  'abidseo.com',
  'antisnoringdevicesstore.com',
  'appuka.com',
  'appsfordroid.com',
  'asminhasfinancas.com.br',
  'asantime.com',
  'bcicoin.com',
  'cardofpower.com',
  'caskedpay.com',
  'cashyourcredit.com',
  'cashtagged.com',
  'compimenta.com',
  'conectalizados.com',
  'designervegas.com',
  'dhcones.com',
  'diariodevagas.com',
  'dinheiramos.com',
  'edorus.com',
  'efojoh.com',
  'fortalezanew.com',
  'frontierdg.com',
  'gameandroid.com.br',
  'ganheidinheiro.com',
  'guiaempregos.com',
  'habits4heal.com',
  'hdavlink.com',
  'leprofyl.com',
  'lijapk.com',
  'lilisons.com',
  'literariosonline.com.br',
  'lobapk.com',
  'locapk.com',
  'lofapk.com',
  'lvoindo.com',
  'mapafinanceiro.com',
  'mendmental.com',
  'metaergo.com',
  'mofapk.com',
  'moneyclubbing.com',
  'moneytice.com',
  'mosescabs.com',
  'mozapk.com',
  'multimilionarios.com.br',
  'nebraskaaz.com',
  'nswapk.com',
  'opapk.com',
  'orapk.com',
  'oswcats.com',
  'pctechblog.com',
  'phytobotanica.com',
  'pickupapi.com',
  'plantassemfim.com',
  'plasmania.com',
  'quadrinhoslegais.com',
  'quefoi.com',
  'receitadecupcake.com',
  'runicash.com',
  'saudedia.com.br',
  'seandowey.com',
  'segroad.com',
  'sellhistory.com',
  'simplyposture.com',
  'suficiencia.com',
  'territoriodeficiente.com',
  'tipslfgarden.com',
  'topcoinhq.com',
  'topenergybargains.com',
  'tuliptoe.com',
  'tuneexpo.com',
  'videoeuro.com',
  'vigolemon.com',
  'virtualtechdicas.com.br',
  'warnseer.com',
  'wealthspara.com',
  'wealthtopa.com',
  'webfinanceiro.com',
  'aplicacoesfinanceiras.com'
];

// --- ARQUIVO JSON PARA ARMAZENAR DADOS ---
const DATA_FILE = path.join(__dirname, 'daily_email_data.json');

// --- OBTER DADOS DO DIA INTEIRO COM FILTRO DE EMAIL ---
async function getDailyEmailData(siteId) {
  try {
    // 1. Dados SEM filtro (todos os visitantes do dia)
    const urlNoFilter = new URL('/api/v1/stats/timeseries', BASE_URL);
    urlNoFilter.search = new URLSearchParams({
      site_id: siteId,
      period: 'day',
      date: '2025-09-18',
      metrics: 'visitors'
    }).toString();
    
    const responseNoFilter = await axios.get(urlNoFilter, {
      headers: AUTH_HEADER,
      timeout: 10000,
    });
    
    let totalVisitors = 0;
    if (responseNoFilter.data && responseNoFilter.data.results) {
      totalVisitors = responseNoFilter.data.results.reduce((sum, hour) => sum + hour.visitors, 0);
    }
    
    // 2. Dados COM filtro (sources com email do dia)
    const urlWithFilter = new URL('/api/v1/stats/timeseries', BASE_URL);
    urlWithFilter.search = new URLSearchParams({
      site_id: siteId,
      period: 'day',
      date: '2025-09-18',
      metrics: 'visitors',
      filters: 'contains:email'
    }).toString();
    
    const responseWithFilter = await axios.get(urlWithFilter, {
      headers: AUTH_HEADER,
      timeout: 10000,
    });
    
    let emailVisitors = 0;
    if (responseWithFilter.data && responseWithFilter.data.results) {
      emailVisitors = responseWithFilter.data.results.reduce((sum, hour) => sum + hour.visitors, 0);
    }
    
    const emailPercentage = totalVisitors > 0 ? Math.round((emailVisitors / totalVisitors) * 100) : 0;
    
    return {
      success: true,
      siteId: siteId,
      totalVisitors: totalVisitors,
      emailVisitors: emailVisitors,
      emailPercentage: emailPercentage,
      timestamp: new Date().toISOString()
    };
    
  } catch (error) {
    if (error.response?.status === 404) {
      return { success: false, siteId: siteId, error: 'Site não encontrado' };
    } else if (error.response?.status === 401) {
      return { success: false, siteId: siteId, error: 'Sem permissão' };
    } else {
      return { 
        success: false, 
        siteId: siteId, 
        error: `${error.response?.status || error.message}` 
      };
    }
  }
}

// --- COLETAR DADOS DE TODOS OS SITES ---
async function collectDailyEmailData() {
  console.log('🚀 INICIANDO COLETA DE DADOS DIÁRIOS COM FILTRO DE EMAIL...\n');
  console.log(`📊 Coletando dados de ${MONITORED_SITES.length} sites`);
  console.log(`📅 Data: 2025-09-18 (dia inteiro)`);
  console.log(`📧 Filtro: sources com email`);
  console.log(`💾 Armazenando em: ${DATA_FILE}\n`);
  
  const startTime = new Date();
  const currentTimestamp = startTime.toISOString();
  
  // Carregar dados existentes ou criar nova estrutura
  let allData = {
    metadata: {
      lastUpdate: currentTimestamp,
      totalSites: MONITORED_SITES.length,
      period: '2025-09-18'
    },
    collections: {}
  };
  
  // Carregar dados existentes se o arquivo existir
  if (fs.existsSync(DATA_FILE)) {
    try {
      const existingData = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
      allData = existingData;
      allData.metadata.lastUpdate = currentTimestamp;
      console.log(`📂 Dados existentes carregados: ${Object.keys(allData.collections).length} coletas anteriores\n`);
    } catch (error) {
      console.log(`⚠️  Erro ao carregar dados existentes, criando nova estrutura\n`);
    }
  }
  
  // Criar nova coleta
  const collectionId = `collection_${Date.now()}`;
  allData.collections[collectionId] = {
    id: collectionId,
    timestamp: currentTimestamp,
    sites: {},
    summary: {
      totalVisitors: 0,
      totalEmailVisitors: 0,
      averageEmailPercentage: 0,
      successfulSites: 0,
      failedSites: 0
    }
  };
  
  let successfulRequests = 0;
  let failedRequests = 0;
  
  // Coletar dados para cada site
  for (let i = 0; i < MONITORED_SITES.length; i++) {
    const siteId = MONITORED_SITES[i];
    const siteIndex = i + 1;
    
    console.log(`🌐 [${siteIndex}/${MONITORED_SITES.length}] Coletando: ${siteId}`);
    
    const result = await getDailyEmailData(siteId);
    
    if (result.success) {
      successfulRequests++;
      
      // Armazenar dados
      allData.collections[collectionId].sites[siteId] = {
        siteId: siteId,
        totalVisitors: result.totalVisitors,
        emailVisitors: result.emailVisitors,
        emailPercentage: result.emailPercentage,
        timestamp: result.timestamp
      };
      
      // Atualizar summary
      allData.collections[collectionId].summary.totalVisitors += result.totalVisitors;
      allData.collections[collectionId].summary.totalEmailVisitors += result.emailVisitors;
      allData.collections[collectionId].summary.successfulSites++;
      
      console.log(`  ✅ ${result.totalVisitors} total | ${result.emailVisitors} email (${result.emailPercentage}%)`);
    } else {
      failedRequests++;
      
      // Armazenar erro
      allData.collections[collectionId].sites[siteId] = {
        siteId: siteId,
        error: result.error,
        timestamp: result.timestamp
      };
      
      allData.collections[collectionId].summary.failedSites++;
      
      console.log(`  ❌ ${result.error}`);
    }
    
    // Pequena pausa entre requests
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  
  // Calcular percentual médio
  if (allData.collections[collectionId].summary.successfulSites > 0) {
    const sites = Object.values(allData.collections[collectionId].sites)
      .filter(s => s.emailPercentage !== undefined);
    
    if (sites.length > 0) {
      allData.collections[collectionId].summary.averageEmailPercentage = Math.round(
        sites.reduce((sum, s) => sum + s.emailPercentage, 0) / sites.length
      );
    }
  }
  
  // Salvar dados no arquivo JSON
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(allData, null, 2));
    console.log(`\n💾 Dados salvos em: ${DATA_FILE}`);
  } catch (error) {
    console.error(`❌ Erro ao salvar arquivo: ${error.message}`);
  }
  
  const endTime = new Date();
  const duration = Math.round((endTime - startTime) / 1000);
  
  console.log(`\n⏱️  Coleta concluída em ${duration} segundos`);
  console.log(`📊 Total de sites: ${MONITORED_SITES.length}`);
  console.log(`✅ Sites com sucesso: ${successfulRequests}`);
  console.log(`❌ Sites com falha: ${failedRequests}`);
  console.log(`📈 Taxa de sucesso: ${Math.round((successfulRequests / MONITORED_SITES.length) * 100)}%`);
  
  // Mostrar summary da coleta
  const summary = allData.collections[collectionId].summary;
  console.log(`\n📊 SUMMARY DA COLETA:`);
  console.log(`   👥 Total de visitantes: ${summary.totalVisitors.toLocaleString()}`);
  console.log(`   📧 Total de visitantes de email: ${summary.totalEmailVisitors.toLocaleString()}`);
  console.log(`   📊 Percentual médio de email: ${summary.averageEmailPercentage}%`);
  console.log(`   ✅ Sites com sucesso: ${summary.successfulSites}`);
  console.log(`   ❌ Sites com falha: ${summary.failedSites}`);
  
  return allData;
}

// --- EXECUÇÃO PRINCIPAL ---
async function main() {
  try {
    const data = await collectDailyEmailData();
    
    console.log('\n✅ COLETA DE DADOS CONCLUÍDA!');
    console.log('🎯 Dados armazenados em formato JSON');
    console.log('📊 Pronto para análise!');
    console.log('\n💡 PRÓXIMOS PASSOS:');
    console.log('   • Execute novamente para nova coleta');
    console.log('   • Use o data-analyzer.js para analisar');
    console.log('   • Compare variações entre coletas');
    
  } catch (error) {
    console.error('\n💥 Erro inesperado:', error.message);
  }
}

// Executar
main();
