// Página /painel/contas: as contas do TikTok e do Instagram para onde os agentes publicam.
// Duas telas. Primeiro as integrações (um cartão por rede, com "Conectar" e a chave de ligar);
// ao abrir uma rede (#tiktok ou #instagram), a lista das contas dela: conta, agente e estado,
// com uma linha tracejada por vaga livre. As vagas vêm do plano e valem para as duas redes juntas.
// shortcut: as contas, a pausa, o agente de cada conta e as redes desligadas ficam neste navegador (a lista
// é a mesma chave da página Vídeos) e nenhuma conta está conectada de verdade, porque ainda não há login
// com TikTok/Instagram. Quando houver, o botão "Conectar" abre o OAuth da rede e tudo vai para o Supabase.
// No TikTok, "Conectar" já confere o perfil público pela Apify (/api/tiktok, ver tiktok.js) e guarda nome, foto e números.

const { limitesDe } = require('./planos');

function paginaContas({ icl, ags, plano, hosted, email, base, tiktok }) {
  // Contas do TikTok conectadas pelo login oficial (tiktok.js). Só nome e foto: as chaves de acesso nunca vêm para cá.
  const oauth = (Array.isArray(tiktok) ? tiktok : []).map((c) => ({ id: String(c.open_id), nome: String(c.nome || 'TikTok').slice(0, 80), foto: /^data:image\/(jpeg|png|webp);base64,/.test(c.foto || '') ? c.foto : '' }));
  const pedidas = (Array.isArray(hosted) ? hosted : [])
    .filter((c) => c && (c.rede === 'tiktok' || c.rede === 'instagram') && c.handle)
    .map((c) => ({ rede: c.rede, handle: String(c.handle).replace(/^@+/, '').slice(0, 40) }));
  const pl = plano || {};
  const vagas = limitesDe(pl).contas;
  const nomePlano = { basic: 'Basic', pro: 'Pro', plus: 'Plus', ultra: 'Business', agency: 'Agency' }[pl.escolhido] || '';
  const agentes = (Array.isArray(ags) ? ags : []).map((a) => ({ id: String(a.id), nome: String(a.nome || 'Agente'), cor: /^#[0-9a-f]{3,8}$/i.test(a.cor || '') ? a.cor : '#8B5CF6' }));

  const svg = (d, w) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w || 1.6}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const fora = svg('<path d="M14 4h6v6"/><path d="M20 4l-9 9"/><path d="M18 14v3.5a2.5 2.5 0 0 1-2.5 2.5h-9A2.5 2.5 0 0 1 4 17.5v-9A2.5 2.5 0 0 1 6.5 6H10"/>');
  const volta = svg('<path d="M19 12H5"/><path d="m11 18-6-6 6-6"/>', 1.8);
  const lupa = svg('<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>');
  const info = svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01" stroke-width="2.2"/>');
  const pausa = svg('<rect x="7" y="5.5" width="3.2" height="13" rx="1"/><rect x="13.8" y="5.5" width="3.2" height="13" rx="1"/>');
  const play = svg('<path d="M8 5.8v12.4a.8.8 0 0 0 1.2.7l9.6-6.2a.8.8 0 0 0 0-1.4L9.2 5.1A.8.8 0 0 0 8 5.8Z"/>');
  const chev = svg('<path d="m7 10 5 5 5-5"/>', 1.8);
  const check = svg('<path d="m5 12.5 4.5 4.5L19 7.5"/>', 2);
  const pontos = '<svg class="ic" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="12" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="18.5" cy="12" r="1.5"/></svg>';

  const tiktokLogo = '<svg class="ic marca-tt" viewBox="-1 -1 26 26" aria-hidden="true"><path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="#25F4EE" transform="translate(-.7 -.7)"/><path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="#FE2C55" transform="translate(.7 .7)"/><path d="M12.53.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z" fill="#fff"/></svg>';
  const logoDe = (r) => (r === 'tiktok' ? tiktokLogo : icl(r));
  const REDES = {
    tiktok: { nome: 'TikTok', site: 'tiktok.com', url: 'https://www.tiktok.com', txt: 'Publique os vídeos dos seus agentes nas contas do TikTok da sua marca e acompanhe tudo pelo painel.' },
    instagram: { nome: 'Instagram', site: 'instagram.com', url: 'https://www.instagram.com', txt: 'Publique Reels e carrosséis nas contas do Instagram da sua marca, direto pelo painel do Perseu.' },
  };
  const cartao = (r) => `
          <article class="ct-int r-${r}" data-int="${r}">
            <span class="ct-logo" aria-hidden="true">${logoDe(r)}</span>
            <div class="ct-int-corpo">
              <h2>${REDES[r].nome}</h2>
              <a class="ct-site" href="${REDES[r].url}" target="_blank" rel="noopener">${REDES[r].site}${fora}</a>
              <p>${REDES[r].txt}</p>
            </div>
            <div class="ct-int-pe">
              <button type="button" class="ct-bt claro" data-abre="${r}">Conectar</button>
              <span class="ct-int-n" data-n="${r}"></span>
              <button type="button" class="ct-sw" data-liga="${r}" role="switch" aria-checked="false" aria-label="Integração com o ${REDES[r].nome}"></button>
            </div>
          </article>`;

  // Redes que ainda não existem no Perseu: só para mostrar o que vem por aí.
  const BREVE = [
    { id: 'youtube', nome: 'YouTube', site: 'youtube.com', url: 'https://www.youtube.com', txt: 'Publicar os vídeos dos seus agentes como Shorts no canal da sua marca.',
      logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="5" width="20" height="14" rx="4.2" fill="#FF0033"/><path d="M10 9.2v5.6l4.8-2.8z" fill="#fff"/></svg>' },
    { id: 'facebook', nome: 'Facebook', site: 'facebook.com', url: 'https://www.facebook.com', txt: 'Levar os Reels e carrosséis para a página da sua marca no Facebook.',
      logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#0866FF"/><path d="M13.3 21.9v-6.8h2.3l.4-2.8h-2.7v-1.8c0-.8.4-1.5 1.6-1.5H16V6.6a15 15 0 0 0-2.1-.2c-2.2 0-3.5 1.3-3.5 3.6v2.3H8v2.8h2.4v6.8z" fill="#fff"/></svg>' },
    { id: 'pinterest', nome: 'Pinterest', site: 'pinterest.com', url: 'https://www.pinterest.com', txt: 'Transformar os carrosséis em Pins que levam pessoas para o seu app.',
      logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#E60023"/><path d="M12.3 5.6c-3.6 0-5.4 2.6-5.4 4.7 0 1.3.5 2.4 1.5 2.8.2.1.3 0 .4-.2l.2-.6c0-.2 0-.3-.1-.5-.3-.4-.5-.9-.5-1.6 0-2 1.5-3.9 4-3.9 2.2 0 3.4 1.3 3.4 3.1 0 2.4-1 4.3-2.6 4.3-.9 0-1.5-.7-1.3-1.6.2-1 .7-2.2.7-2.9 0-.7-.4-1.2-1.1-1.2-.9 0-1.6.9-1.6 2.2 0 .8.3 1.3.3 1.3l-1.1 4.6c-.3 1.3 0 3 0 3.2 0 .1.1.1.2 0 .1-.1 1-1.3 1.4-2.6l.5-2.1c.3.6 1.1 1.1 2 1.1 2.6 0 4.4-2.4 4.4-5.6 0-2.4-2.1-4.7-5.2-4.7z" fill="#fff"/></svg>' },
    { id: 'threads', nome: 'Threads', site: 'threads.com', url: 'https://www.threads.com', txt: 'Postar textos e imagens dos seus agentes no perfil da marca no Threads.',
      logo: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="5.5" fill="#000"/><path d="M15.4 11.6c-.1 0-.1-.1-.2-.1-.1-1.9-1.2-3-2.9-3-1 0-1.9.4-2.4 1.2l.9.6c.4-.6 1-.7 1.5-.7.6 0 1 .2 1.3.5.2.3.4.6.4 1.1-.5-.1-1-.1-1.6-.1-1.6.1-2.6 1-2.5 2.3 0 .6.4 1.2.9 1.5.5.3 1.1.5 1.7.4.8 0 1.5-.4 1.9-1 .3-.4.5-1 .6-1.7.4.2.7.6.8 1 .3.8.3 2-.7 3-.9.9-1.9 1.2-3.5 1.3-1.8 0-3.1-.6-4-1.7-.8-1-1.2-2.5-1.3-4.4 0-1.9.4-3.4 1.3-4.4.9-1.1 2.2-1.7 4-1.7 1.8 0 3.2.6 4.1 1.7.4.6.8 1.2 1 2l1.1-.3c-.2-1-.7-1.8-1.2-2.4-1.2-1.4-2.9-2.2-5-2.2-2.2 0-3.9.7-5 2.1-1 1.3-1.6 3-1.6 5.2s.5 3.9 1.6 5.2c1.1 1.4 2.8 2.1 5 2.1 1.9 0 3.3-.5 4.4-1.6 1.5-1.5 1.4-3.3 1-4.4-.4-.8-1-1.4-1.9-1.8zm-3.2 3c-.7 0-1.4-.3-1.4-.9 0-.5.3-1 1.5-1.1h.4c.4 0 .9 0 1.3.1-.2 1.6-.9 1.9-1.8 1.9z" fill="#fff"/></svg>' },
  ];
  const cartaoBreve = (b) => `
          <article class="ct-int breve r-${b.id}" data-int="${b.id}" data-breve>
            <span class="ct-logo marca" aria-hidden="true">${b.logo}</span>
            <div class="ct-int-corpo">
              <h2>${b.nome}</h2>
              <a class="ct-site" href="${b.url}" target="_blank" rel="noopener">${b.site}${fora}</a>
              <p>${b.txt} Disponível em breve.</p>
            </div>
            <div class="ct-int-pe">
              <button type="button" class="ct-bt claro" data-breve-bt="${b.nome}">Ver integração</button>
              <span class="ct-int-n"><em class="ct-breve">Em breve</em></span>
              <button type="button" class="ct-sw" role="switch" aria-checked="false" disabled aria-label="Integração com o ${b.nome}, disponível em breve"></button>
            </div>
          </article>`;

  const html = `
    <div class="ct" id="ct">

      <section class="ct-tela" id="ct-integ" aria-labelledby="ct-integ-t">
        <header class="ct-cab">
          <h1 id="ct-integ-t">Contas</h1>
          <p>Conecte as redes onde os seus agentes publicam e acompanhe tudo pelo painel.</p>
        </header>
        <div class="ct-barra">
          <div class="ct-abas" role="tablist" aria-label="Filtrar integrações">
            <button type="button" role="tab" data-f="todas" aria-selected="true">Todas as redes</button>
            <button type="button" role="tab" data-f="conectadas" aria-selected="false">Conectadas</button>
            <button type="button" role="tab" data-f="disponiveis" aria-selected="false">Disponíveis</button>
            <button type="button" role="tab" data-f="breve" aria-selected="false">Em breve</button>
          </div>
          <label class="ct-busca">${lupa}<input id="ct-busca-int" type="search" placeholder="Buscar" aria-label="Buscar rede" autocomplete="off"></label>
        </div>
        <div class="ct-ints" id="ct-ints">${cartao('tiktok')}${cartao('instagram')}${BREVE.map(cartaoBreve).join('')}</div>
        <p class="ct-vazio-int" id="ct-vazio-int" hidden>Nenhuma rede neste filtro.</p>
        <p class="ct-nota" id="ct-nota"></p>
      </section>

      <section class="ct-tela" id="ct-rede" aria-labelledby="ct-rede-t" hidden>
        <header class="ct-r-cab">
          <div class="ct-r-tit">
            <a class="ct-volta" href="#" data-volta aria-label="Voltar para as integrações">${volta}</a>
            <span class="ct-r-logo" id="ct-r-logo" aria-hidden="true"></span>
            <h1 id="ct-rede-t">Contas</h1>
            <span class="ct-r-sub" id="ct-r-sub"></span>
            <span class="ct-info" tabindex="0" role="img" aria-label="As vagas vêm do seu plano e valem para o TikTok e o Instagram juntos." title="As vagas vêm do seu plano e valem para o TikTok e o Instagram juntos.">${info}</span>
          </div>
          <div class="ct-r-acoes">
            <span class="ct-vagas" id="ct-vagas"></span>
            <a class="ct-pilula" href="${base}/planos" target="_top">${icl('mais')}Vagas</a>
            <button type="button" class="ct-bt escuro" id="ct-add">${icl('mais')}<span>Adicionar conta</span></button>
            <span class="ct-mais-w"><button type="button" class="ct-mais" id="ct-r-menu" aria-haspopup="menu" aria-expanded="false" aria-label="Mais opções da rede">${pontos}</button></span>
          </div>
        </header>
        <label class="ct-busca ct-busca-r">${lupa}<input id="ct-busca-conta" type="search" placeholder="Buscar @ ou nome" aria-label="Buscar conta" autocomplete="off"></label>
        <div class="ct-tab" role="table" aria-labelledby="ct-rede-t">
          <div class="ct-tr ct-th" role="row"><span role="columnheader">Conta</span><span role="columnheader">Agente</span><span role="columnheader">Estado</span><span></span></div>
          <div id="ct-linhas" role="rowgroup"></div>
        </div>
        <div id="ct-livres"></div>
        <a class="ct-mais-vagas" href="${base}/planos" target="_top"><span>${icl('mais')}</span>Mais vagas</a>
      </section>
    </div>
    <p class="ct-toast" id="ct-toast" role="status" aria-live="polite"></p>`;

  const css = `
/* Modal de excluir conta: visual escuro da landing */
.ct-rm{border:0;padding:0;background:none;max-width:none;max-height:none;color:var(--text);font-family:Inter,system-ui,sans-serif;color-scheme:dark}
.ct-rm::backdrop{background:rgba(10,10,10,.6);backdrop-filter:blur(6px)}
.ct-rm[open] .ct-rm-caixa{animation:ct-rm-entra .34s cubic-bezier(.22,.8,.24,1) both}
@keyframes ct-rm-entra{from{opacity:0;transform:translateY(10px) scale(.97)}to{opacity:1;transform:none}}
.ct-rm-caixa{width:min(380px,calc(100vw - 32px));display:flex;flex-direction:column;align-items:center;text-align:center;padding:28px 24px 22px;border-radius:20px;background:radial-gradient(90% 55% at 50% 0,rgba(239,68,68,.12),transparent 70%),var(--bg);border:1px solid rgba(255,255,255,.12);box-shadow:0 40px 90px -30px rgba(0,0,0,.85)}
.ct-rm-av{width:56px;height:56px;margin-bottom:16px;border-radius:50%;display:grid;place-items:center;background:linear-gradient(165deg,var(--azul-fundo),var(--azul));color:#fff;font-size:22px;font-weight:600;box-shadow:0 0 0 4px var(--bg),0 0 0 5px rgba(239,68,68,.35)}
.ct-rm-av.foto{background:var(--bg-elev-2)}.ct-rm-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.ct-rm b{font-size:17px;font-weight:600;color:var(--text-forte);letter-spacing:-.01em;word-break:break-word}
.ct-rm p{margin:8px 0 0;color:var(--text-2);font-size:13.5px;line-height:1.5}
.ct-rm small{display:block;margin-top:6px;color:var(--text-3);font-size:12.5px;line-height:1.45}.ct-rm small:empty{display:none}
.ct-rm-bts{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin-top:22px}
.ct-rm-bts button{height:42px;border-radius:10px;border:0;font:inherit;font-size:14px;font-weight:500;cursor:pointer;transition:transform .2s cubic-bezier(.22,.8,.24,1),filter .2s,color .2s}
.ct-rm-nao{background:linear-gradient(180deg,rgba(39,39,39,.22),rgba(104,104,104,.22));color:var(--text);box-shadow:0 4px 5px rgba(22,22,22,.35),0 1px 2px rgba(22,22,22,.5)}
.ct-rm-sim{background:linear-gradient(165deg,#DC2626,#EF4444);color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.2),0 3px 3px rgba(127,29,29,.35),0 8px 16px -6px rgba(220,38,38,.45)}
.ct-rm-bts button:hover{transform:translateY(-1px);filter:brightness(1.08);color:#fff}
.ct-rm-bts button:focus-visible{outline:2px solid var(--azul-gelo);outline-offset:2px}
@media (prefers-reduced-motion:reduce){.ct-rm *{animation:none!important;transition:none!important}}
.ct{position:relative;flex:1;min-width:0;padding:40px 48px 64px;color:#111827}
.ct .ic{flex:none}
.ct>.ct-lado{position:absolute;top:12px;left:12px;margin:0}
.ct-tela[hidden]{display:none}
.ct-tela{max-width:1080px;margin:0 auto}
.ct-cab h1{margin:0;font-size:26px;font-weight:600;line-height:34px;letter-spacing:-.02em}
.ct-cab p{margin:4px 0 0;font-size:14px;color:#6B7280}

.ct-barra{display:flex;gap:12px;margin-top:22px}
.ct-abas{flex:1;display:flex;gap:2px;padding:4px;border:1px solid #E5E7EB;border-radius:11px;background:#fff}
.ct-abas button{height:32px;padding:0 12px;border-radius:7px;font-size:13.5px;font-weight:500;color:#4B5563;transition:background .15s,color .15s}
.ct-abas button:hover{color:#111827}
.ct-abas button[aria-selected=true]{background:#F3F4F6;color:#111827;font-weight:600}
.ct-abas button:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.ct-busca{display:flex;align-items:center;gap:8px;flex:0 0 240px;height:42px;padding:0 12px;border:1px solid #E5E7EB;border-radius:11px;background:#fff;color:#9CA3AF;cursor:text;transition:border-color .15s,box-shadow .15s}
.ct-busca:focus-within{border-color:#93C5FD;box-shadow:0 0 0 3px rgba(37,99,235,.1)}
.ct-busca .ic{width:16px;height:16px}
.ct-busca input{flex:1;min-width:0;height:100%;border:0;background:none;font-size:14px;color:#111827;outline:none}
.ct-busca input::placeholder{color:#9CA3AF}
.ct-busca input::-webkit-search-cancel-button{display:none}

.ct-ints{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:14px;margin-top:20px}
.ct-int{position:relative;display:flex;flex-direction:column;border:1px solid #E5E7EB;border-radius:14px;background:#fff;overflow:hidden;box-shadow:0 1px 2px rgba(16,24,40,.03);transition:box-shadow .2s,border-color .2s}
.ct-int:hover{border-color:#D9DDE3;box-shadow:0 6px 20px -12px rgba(16,24,40,.18)}
.ct-int::before{content:"";position:absolute;top:-70px;right:-40px;width:260px;height:150px;pointer-events:none;filter:blur(28px);opacity:.55}
.ct-int.r-tiktok::before{background:radial-gradient(closest-side,rgba(37,244,238,.35),transparent),radial-gradient(closest-side at 70% 60%,rgba(254,44,85,.28),transparent)}
.ct-int.r-instagram::before{background:radial-gradient(closest-side,rgba(253,186,116,.45),transparent),radial-gradient(closest-side at 70% 60%,rgba(225,48,108,.28),transparent)}
.ct-logo{position:absolute;top:0;right:0;display:grid;place-items:center;width:52px;height:52px;border:1px solid #E9EBEF;border-top:0;border-right:0;border-radius:0 0 0 14px;background:#fff;box-shadow:-2px 3px 10px -4px rgba(16,24,40,.14)}
.ct-logo .ic{width:26px;height:26px;stroke-width:1.7}
.ct-logo .marca-tt{width:24px;height:24px}
.r-instagram .ct-logo .ic{color:#E1306C}
.ct-int[hidden]{display:none}
.ct-logo.marca svg{width:26px;height:26px}
.ct-int.r-youtube::before{background:radial-gradient(closest-side,rgba(255,0,51,.22),transparent)}
.ct-int.r-facebook::before{background:radial-gradient(closest-side,rgba(8,102,255,.22),transparent)}
.ct-int.r-pinterest::before{background:radial-gradient(closest-side,rgba(230,0,35,.18),transparent),radial-gradient(closest-side at 70% 60%,rgba(253,186,116,.25),transparent)}
.ct-int.r-threads::before{background:radial-gradient(closest-side,rgba(148,163,184,.35),transparent)}
.ct-breve{display:inline-flex;white-space:nowrap;align-items:center;height:20px;padding:0 8px;border-radius:999px;background:#F3F4F6;font-style:normal;font-size:11.5px;font-weight:500;color:#6B7280}
.ct-int .ct-sw:disabled{opacity:.6;cursor:not-allowed}
.ct-int-corpo{position:relative;padding:20px 16px 16px}
.ct-int h2{margin:0;font-size:16px;font-weight:600;color:#111827}
.ct-site{display:inline-flex;align-items:center;gap:4px;margin-top:4px;font-size:13px;color:#6B7280;text-decoration:none}
.ct-site:hover{color:#111827}.ct-site .ic{width:12px;height:12px}
.ct-int p{margin:12px 0 0;font-size:14px;line-height:21px;color:#4B5563}
.ct-int-pe{display:flex;align-items:center;gap:10px;margin-top:auto;padding:12px 16px;border-top:1px solid #F0F1F3}
.ct-int-n{flex:1;font-size:12.5px;color:#6B7280}
.ct-vazio-int{margin:24px 0 0;font-size:14px;color:#6B7280}.ct-vazio-int[hidden]{display:none}
.ct-nota{margin:16px 0 0;font-size:12.5px;color:#9CA3AF}

.ct-bt{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:34px;padding:0 13px;border-radius:9px;font-size:13.5px;font-weight:500;white-space:nowrap;text-decoration:none;transition:background .15s,border-color .15s,transform .12s,box-shadow .15s}
.ct-bt .ic{width:16px;height:16px}
.ct-bt:active{transform:scale(.98)}
.ct-bt:focus-visible{outline:2px solid #93C5FD;outline-offset:2px}
.ct-bt.claro{border:1px solid #E5E7EB;background:#fff;color:#111827;box-shadow:0 1px 1px rgba(16,24,40,.03)}.ct-bt.claro:hover{background:#F9FAFB;border-color:#D9DDE3}
.ct-bt.escuro{height:38px;padding:0 16px 0 13px;border:0;border-radius:11px;background:#111827;color:#fff;box-shadow:inset 0 1px 0 rgba(255,255,255,.12),0 1px 2px rgba(16,24,40,.2)}.ct-bt.escuro:hover{background:#1F2937}
.ct-bt.azul{border:0;background:#2563EB;color:#fff}.ct-bt.azul:hover{background:#1D4ED8}
.ct-bt:disabled{opacity:.4;cursor:not-allowed;transform:none}

.ct-sw{position:relative;flex:none;width:34px;height:20px;border-radius:999px;background:#E5E7EB;transition:background .2s}
.ct-sw::after{content:"";position:absolute;top:2px;left:2px;width:16px;height:16px;border-radius:50%;background:#fff;box-shadow:0 1px 2px rgba(16,24,40,.25);transition:transform .2s cubic-bezier(.3,1.3,.5,1)}
.ct-sw[aria-checked=true]{background:#2563EB}.ct-sw[aria-checked=true]::after{transform:translateX(14px)}
.ct-sw:focus-visible{outline:2px solid #93C5FD;outline-offset:2px}

.ct-r-cab{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap}
.ct-r-tit{display:flex;align-items:center;gap:10px;min-width:0}
.ct-r-logo{display:grid;place-items:center;flex:none;width:32px;height:32px;border:1px solid #E9EBEF;border-radius:9px;background:#fff;box-shadow:0 1px 3px rgba(16,24,40,.08)}
.ct-r-logo .ic{width:18px;height:18px;stroke-width:1.8}
.ct-r-logo .marca-tt{width:17px;height:17px}
.ct-r-logo.r-instagram .ic{color:#E1306C}
::view-transition-group(ct-logo){animation-duration:.42s;animation-timing-function:cubic-bezier(.22,1,.36,1)}
::view-transition-old(ct-logo),::view-transition-new(ct-logo){animation-duration:.42s;animation-timing-function:cubic-bezier(.22,1,.36,1);height:100%}
.ct-volta{display:grid;place-items:center;width:32px;height:32px;margin-left:-6px;border-radius:8px;color:#111827}
.ct-volta:hover{background:#F3F4F6}.ct-volta .ic{width:19px;height:19px}
.ct-volta:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.ct-r-tit h1{margin:0;font-size:18px;font-weight:600;letter-spacing:-.01em;white-space:nowrap}
.ct-r-sub{font-size:13.5px;color:#6B7280;white-space:nowrap}
.ct-info{display:grid;place-items:center;color:#9CA3AF;cursor:help}.ct-info .ic{width:16px;height:16px}
.ct-r-acoes{display:flex;align-items:center;gap:8px}
.ct-vagas{display:inline-flex;align-items:center;gap:8px;margin-right:4px;font-size:13px;color:#6B7280;white-space:nowrap}
.ct-vagas b{font-weight:600;color:#111827}
.ct-vagas i{position:relative;display:block;width:40px;height:4px;border-radius:2px;background:#E5E7EB;overflow:hidden}
.ct-vagas i::after{content:"";position:absolute;inset:0 auto 0 0;width:var(--p,0%);border-radius:2px;background:#111827;transition:width .3s}
.ct-vagas.cheio i::after{background:#D97706}
.ct-pilula{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 9px;border-radius:7px;background:#F3F4F6;font-size:12.5px;font-weight:600;color:#111827;text-decoration:none;white-space:nowrap}
.ct-pilula:hover{background:#E9EBEF}.ct-pilula .ic{width:13px;height:13px;stroke-width:2}
.ct-mais-w{position:relative;display:inline-flex}
.ct-mais{display:grid;place-items:center;width:34px;height:34px;border:1px solid #E5E7EB;border-radius:9px;background:#fff;color:#4B5563;transition:background .15s}
.ct-mais:hover,.ct-mais[aria-expanded=true]{background:#F3F4F6;color:#111827}.ct-mais .ic{width:17px;height:17px}
.ct-mais:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.ct-l .ct-mais{width:30px;height:30px;border-radius:8px}

.ct-busca-r{width:240px;height:36px;margin-top:22px;border-radius:9px;background:#F9FAFB}
.ct-tab{margin-top:12px;border:1px solid #E5E7EB;border-radius:12px;background:#fff}
.ct-tr{display:grid;grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) minmax(0,1fr) auto;align-items:center;column-gap:16px;padding:0 10px 0 12px}
.ct-th{height:36px;border-bottom:1px solid #EEF0F3;font-size:11.5px;font-weight:500;letter-spacing:.04em;text-transform:uppercase;color:#6B7280}
.ct-l{min-height:52px;border-bottom:1px solid #F1F2F4}
.ct-l:last-child{border-bottom:0}
.ct-l.novo{animation:ct-novo 2s ease-out}
@keyframes ct-novo{0%,40%{background:#F0F6FF}}
.ct-conta{display:flex;align-items:center;gap:10px;min-width:0}
.ct-av{position:relative;display:grid;place-items:center;flex:none;width:28px;height:28px;border-radius:50%;background:#F3F4F6;font-size:12px;font-weight:600;color:#374151}
.ct-av.tracejado{background:#FFFBEB;color:#A16207;outline:1.5px dashed #FCD34D;outline-offset:-1.5px}
.ct-av-rede{position:absolute;right:-4px;bottom:-4px;display:grid;place-items:center;width:15px;height:15px;border-radius:50%;background:#fff;box-shadow:0 0 0 1px #E5E7EB}
.ct-av-rede .ic{width:9px;height:9px;stroke-width:2}.r-instagram .ct-av-rede{color:#E1306C}
.ct-conta b{font-size:14px;font-weight:600;color:#111827;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ct-conta small{font-size:13px;color:#6B7280;white-space:nowrap}
.ct-ag{position:relative;min-width:0}
.ct-ag-bt{display:inline-flex;align-items:center;gap:8px;height:30px;max-width:100%;padding:0 6px 0 8px;margin-left:-8px;border-radius:8px;font-size:13.5px;font-weight:500;color:#111827;transition:background .15s}
.ct-ag-bt:hover,.ct-ag-bt[aria-expanded=true]{background:#F3F4F6}
.ct-ag-bt .ic{width:14px;height:14px;color:#9CA3AF}
.ct-ag-bt span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ct-ag-bt:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.ct-ponto{flex:none;width:8px;height:8px;border-radius:50%;background:var(--c,#9CA3AF)}
.ct-ag-bt.sem{color:#6B7280}.ct-ag-bt.sem .ct-ponto{background:#D1D5DB}
.ct-est{display:inline-flex;align-items:center;gap:7px;font-size:13.5px;font-weight:500;color:#111827;white-space:nowrap}
.ct-est::before{content:"";width:7px;height:7px;border-radius:50%;background:var(--c)}
.ct-est.buscando{--c:#3B82F6;color:#1D4ED8}.ct-est.buscando::before{animation:ct-pisca 1s ease-in-out infinite}@keyframes ct-pisca{50%{opacity:.3}}
.ct-av.foto{background:none}.ct-av img{width:100%;height:100%;border-radius:50%;object-fit:cover}
.ct-verif{display:inline-grid;place-items:center;width:14px;height:14px;margin-left:5px;border-radius:50%;background:#20D5EC;color:#fff;vertical-align:-2px}.ct-verif .ic{width:9px;height:9px;stroke-width:3}
.ct-livre-erro.info{color:#2563EB}
.ct-est.ok{--c:#22C55E}.ct-est.espera{--c:#9CA3AF;color:#4B5563}.ct-est.criando{--c:#F59E0B}.ct-est.pausada{--c:#D1D5DB;color:#9CA3AF}
.ct-l-acoes{display:flex;align-items:center;gap:6px}
.ct-l-acoes .ct-bt{height:30px;padding:0 12px;border-radius:999px;background:#F3F4F6;border:0;font-weight:600;color:#111827}
.ct-l-acoes .ct-bt:hover{background:#E9EBEF}
.ct-vazio{padding:28px 16px;text-align:center;font-size:13.5px;color:#6B7280}

.ct-livre{display:flex;align-items:center;gap:10px;width:100%;min-height:42px;margin-top:8px;padding:0 12px;border:1px dashed #D5D9DF;border-radius:12px;background:transparent;font-size:13.5px;color:#4B5563;text-align:left;transition:border-color .15s,background .15s}
button.ct-livre:hover{border-color:#B9C0C9;background:#FAFAFB;color:#111827}
button.ct-livre:focus-visible{outline:2px solid #93C5FD;outline-offset:1px}
.ct-livre>.ct-mais-ic{display:grid;place-items:center;flex:none;width:22px;height:22px;border-radius:50%;background:#F3F4F6;color:#374151}
.ct-livre>.ct-mais-ic .ic{width:13px;height:13px;stroke-width:2}
.ct-livre>span:nth-child(2){flex:1}
.ct-livre small{font-size:12px;color:#9CA3AF}
.ct-livre.form{border-style:solid;border-color:#93C5FD;background:#fff;box-shadow:0 0 0 3px rgba(37,99,235,.08);padding:5px 6px 5px 12px}
.ct-livre.form em{font-style:normal;color:#9CA3AF}
.ct-livre.form input{flex:1;min-width:0;height:30px;border:0;background:none;font-size:14px;color:#111827;outline:none}
.ct-livre.form .ct-bt{height:30px}
.ct-livre-erro{margin:6px 2px 0;font-size:12.5px;color:#DC2626}.ct-livre-erro:empty{display:none}
.ct-mais-vagas{display:inline-flex;align-items:center;gap:10px;margin-top:10px;padding:4px 12px 4px 12px;border-radius:10px;font-size:13.5px;color:#4B5563;text-decoration:none}
.ct-mais-vagas:hover{color:#111827;background:#F9FAFB}
.ct-mais-vagas span{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#F3F4F6;color:#374151}.ct-mais-vagas .ic{width:13px;height:13px;stroke-width:2}
.ct-mais-vagas.destaque{color:#B45309}.ct-mais-vagas.destaque span{background:#FEF3C7;color:#B45309}

.ct-pop{position:absolute;right:0;top:calc(100% + 6px);z-index:40;min-width:200px;padding:5px;border:1px solid #E5E7EB;border-radius:11px;background:#fff;box-shadow:0 16px 36px -10px rgba(16,24,40,.22),0 2px 6px rgba(16,24,40,.05);animation:ct-entra .16s cubic-bezier(.22,1,.36,1)}
.ct-ag .ct-pop{left:-8px;right:auto}
@keyframes ct-entra{from{opacity:0;transform:translateY(-4px) scale(.98)}}
.ct-pop button,.ct-pop a{display:flex;align-items:center;gap:10px;width:100%;min-height:34px;padding:6px 10px;border-radius:7px;font-size:13.5px;color:#374151;text-align:left;white-space:nowrap;text-decoration:none;outline:none}
.ct-pop button:hover,.ct-pop a:hover,.ct-pop button:focus-visible,.ct-pop a:focus-visible{background:#F3F4F6;color:#111827}
.ct-pop .ic{width:16px;height:16px;color:#6B7280}
.ct-pop button span{flex:1}.ct-pop i{display:none}.ct-pop i .ic{color:#2563EB}.ct-pop [aria-selected=true] i{display:grid}
.ct-pop hr{margin:4px 2px;border:0;border-top:1px solid #F3F4F6}
.ct-pop .perigo:hover,.ct-pop .perigo:focus-visible{background:#FEF2F2;color:#DC2626}.ct-pop .perigo:hover .ic{color:#DC2626}

.ct-toast{position:fixed;left:50%;bottom:24px;z-index:95;max-width:min(520px,calc(100vw - 32px));margin:0;padding:11px 16px;border-radius:10px;background:#111827;color:#fff;font-size:13.5px;line-height:19px;box-shadow:0 12px 30px rgba(0,0,0,.2);opacity:0;transform:translate(-50%,16px);pointer-events:none;transition:opacity .2s,transform .2s}
.ct-toast.on{opacity:1;transform:translate(-50%,0)}

@media (max-width:800px){.ct{padding:24px 16px 48px}.ct>.ct-lado{display:none}}
@media (max-width:640px){
  .ct-barra{flex-direction:column}.ct-busca{flex:none;width:100%}.ct-abas{overflow-x:auto;scrollbar-width:none}.ct-abas button{flex:none}
  .ct-ints{grid-template-columns:minmax(0,1fr)}
  .ct-r-acoes{width:100%}.ct-r-acoes .ct-bt{margin-left:auto}.ct-r-acoes .ct-bt span{display:none}.ct-r-acoes .ct-bt.escuro{width:38px;padding:0}
  .ct-busca-r{width:100%}
  .ct-tr{grid-template-columns:minmax(0,1fr) auto;row-gap:2px;padding:8px 8px 8px 12px}.ct-th>:nth-child(2),.ct-th>:nth-child(3){display:none}
  .ct-l .ct-ag{grid-column:1;grid-row:2;margin-left:38px}.ct-l .ct-est{grid-column:1;grid-row:3;margin-left:38px;font-size:12.5px}.ct-l-acoes{grid-column:2;grid-row:1/4}}
@media (prefers-reduced-motion:reduce){.ct-l.novo,.ct-pop{animation:none}.ct-sw::after{transition:none}}
`;

  const IC = { tiktokLogo, tiktok: icl('tiktok'), instagram: icl('instagram'), videos: icl('videos'), lixo: icl('lixo'), link: icl('link'), mais: icl('mais'), fora, pausa, play, chev, check, pontos };
  const J = (v) => JSON.stringify(v).replace(/</g, '\\u003c');

  const js = `<script>
(function(){
  var $=function(s,r){return (r||document).querySelector(s)},$$=function(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))};
  var raiz=$('#ct');if(!raiz)return;
  var DONO=${J(String(email || ''))},PEDIDAS=${J(pedidas)},IC=${J(IC)},VIDEOS=${J(base + '/videos')},VAGAS=${vagas},PLANO=${J(nomePlano)},AGS=${J(agentes)},OAUTH=${J(oauth)};
  var KC='perseu:contas-destino:'+DONO,KP='perseu:contas-pausa:'+DONO,KG='perseu:contas-agente:'+DONO,KR='perseu:redes-desligadas:'+DONO,KX='perseu:contas-excluidas:'+DONO,PREVIA=${J(base !== '/painel')};
  var REDES={tiktok:'TikTok',instagram:'Instagram'},rede=null,filtro='todas',pop=null,novas={},addAberto=false,buscando={},API_TT=PREVIA?'/api/tiktok-previa':'/api/tiktok';
  function escH(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function le(k,pad){try{var v=JSON.parse(localStorage.getItem(k)||'null');return v==null?pad:v}catch(e){return pad}}
  function grava(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}if(k===KC)dispatchEvent(new Event('perseu:passos'));}
  var tt;function toast(t,ms){var el=$('#ct-toast');el.textContent=t;el.classList.add('on');clearTimeout(tt);tt=setTimeout(function(){el.classList.remove('on')},ms||4500);}
  function limpo(u){return String(u||'').trim().replace(/^@+/,'').toLowerCase();}
  function chave(r,u){return r+':'+limpo(u);}

  // Contas: as adicionadas aqui ou em Vídeos + as pedidas na criação da conta (a equipe Perseu cria).
  function contas(){var vistas={},l=[];
    OAUTH.forEach(function(o){var k='tiktok:oauth:'+o.id;vistas[k]=1;l.push({id:'tt-'+o.id,rede:'tiktok',user:o.nome,oauth:o.id,perfil:{nome:o.nome,foto:o.foto}});});
    var X=le(KX,[]);PEDIDAS.forEach(function(p){var k=chave(p.rede,p.handle);if(vistas[k]||X.indexOf(k)>-1)return;vistas[k]=1;l.push({id:'h-'+k,rede:p.rede,user:limpo(p.handle),hosted:true});});
    le(KC,[]).forEach(function(c){if(!c||!REDES[c.rede])return;var k=chave(c.rede,c.user);if(vistas[k])return;vistas[k]=1;l.push({id:c.id,rede:c.rede,user:limpo(c.user),perfil:c.perfil&&typeof c.perfil==='object'?c.perfil:null});});
    return l;}
  function daRede(r){return contas().filter(function(c){return c.rede===r});}
  function porId(id){return contas().filter(function(c){return c.id===id})[0];}
  function livres(){return Math.max(0,VAGAS-contas().length);}
  function desligada(r){return !!le(KR,{})[r];}
  function pausada(c){return !!le(KP,{})[c.id];}
  function agenteDe(c){var g=le(KG,{}),id=g[c.id];if(id==='-')return null;return AGS.filter(function(a){return a.id===id})[0]||AGS[0]||null;}
  function perfil(c){if(c.oauth)return 'https://www.tiktok.com';return c.rede==='tiktok'?'https://www.tiktok.com/@'+encodeURIComponent(c.user):'https://www.instagram.com/'+encodeURIComponent(c.user)+'/';}
  function plural(n,s,p){return n+' '+(n===1?s:p);}

  // ---------- Tela 1: integrações ----------
  function pintaInteg(){var q=limpo($('#ct-busca-int').value),vis=0;
    ['tiktok','instagram'].forEach(function(r){var n=daRede(r).length,on=n>0&&!desligada(r),card=$('[data-int="'+r+'"]');
      card.querySelector('[data-abre]').textContent=n?'Ver contas':'Conectar';
      card.querySelector('[data-n]').textContent=n?plural(n,'conta','contas')+(desligada(r)?' · desligada':''):'';
      card.querySelector('[data-liga]').setAttribute('aria-checked',on);
      var mostra=(filtro==='todas'||(filtro==='conectadas'&&n>0)||(filtro==='disponiveis'&&!n))&&(!q||REDES[r].toLowerCase().indexOf(q)>-1);
      card.hidden=!mostra;if(mostra)vis++;});
    $$('[data-breve]').forEach(function(card){var nome=card.querySelector('h2').textContent.toLowerCase(),mostra=(filtro==='todas'||filtro==='breve')&&(!q||nome.indexOf(q)>-1);card.hidden=!mostra;if(mostra)vis++;});
    $('#ct-vazio-int').hidden=vis>0;
    var usadas=contas().length;
    $('#ct-nota').textContent=(PLANO?'Seu plano '+PLANO+' tem ':'Sem plano escolhido, você tem ')+plural(VAGAS,'vaga','vagas')+' de conta, '+(usadas?plural(usadas,'usada','usadas'):'nenhuma usada')+'. '+(OAUTH.length>VAGAS?(VAGAS===1?'Só a primeira conta conectada publica':'Só as '+VAGAS+' primeiras contas conectadas publicam')+'. ':'')+'As vagas valem para o TikTok e o Instagram juntos. YouTube, Facebook, Pinterest e Threads chegam em breve.';}

  // ---------- Tela 2: contas de uma rede ----------
  function numero(n){try{return new Intl.NumberFormat('pt-BR',{notation:'compact',maximumFractionDigits:1}).format(n||0)}catch(e){return String(n||0)}}
  function linha(c){var pz=pausada(c),ag=agenteDe(c),ini=c.user.replace(/[^a-z0-9]/g,'').charAt(0).toUpperCase()||'?',pf=c.perfil,busca=buscando[c.id];
    var foto=pf&&/^data:image\\/(jpeg|png|webp);base64,/.test(pf.foto||'')?'<img src="'+pf.foto+'" alt="">':escH(ini);
    var est=c.hosted?'<span class="ct-est criando">Em criação</span>':pz?'<span class="ct-est pausada">Pausada</span>':busca?'<span class="ct-est buscando">Conectando…</span>':pf?'<span class="ct-est ok">Conectada</span>':'<span class="ct-est espera">Aguardando login</span>';
    var sub=c.oauth?'Conectada pelo login do TikTok':pf?escH(pf.nome||REDES[c.rede])+' · '+numero(pf.seguidores)+' seguidores':(c.hosted?'Perseu':REDES[c.rede]);
    var acao=c.hosted||pf?'<a class="ct-bt" href="'+escH(perfil(c))+'" target="_blank" rel="noopener">No perfil</a>':'<button type="button" class="ct-bt" data-conecta'+(busca?' disabled':'')+'>'+(busca?'Conectando…':'Conectar')+'</button>';
    return '<div class="ct-tr ct-l r-'+c.rede+(novas[c.id]?' novo':'')+'" role="row" data-id="'+escH(c.id)+'">'+
      '<span class="ct-conta" role="cell"><span class="ct-av'+(c.hosted?' tracejado':'')+(pf&&pf.foto?' foto':'')+'" aria-hidden="true">'+foto+'<span class="ct-av-rede">'+IC[c.rede]+'</span></span><b>'+(c.oauth?'':'@')+escH(c.user)+(pf&&pf.verificado?'<i class="ct-verif" title="Conta verificada">'+IC.check+'</i>':'')+'</b><small>'+sub+'</small></span>'+
      '<span class="ct-ag" role="cell"><button type="button" class="ct-ag-bt'+(ag?'':' sem')+'" data-ag aria-haspopup="listbox" aria-expanded="false" aria-label="Agente de @'+escH(c.user)+': '+escH(ag?ag.nome:'sem agente')+'"><i class="ct-ponto" style="--c:'+(ag?ag.cor:'')+'"></i><span>'+escH(ag?ag.nome:'Sem agente')+'</span>'+IC.chev+'</button></span>'+
      '<span role="cell">'+est+'</span>'+
      '<span class="ct-l-acoes" role="cell">'+acao+
        '<span class="ct-mais-w"><button type="button" class="ct-mais" data-menu aria-haspopup="menu" aria-expanded="false" aria-label="Mais opções de @'+escH(c.user)+'">'+IC.pontos+'</button></span></span>'+
    '</div>';}

  function pintaRede(){var l=daRede(rede),q=limpo($('#ct-busca-conta').value),todas=contas().length,L=livres();
    $('#ct-rede-t').textContent='Contas do '+REDES[rede];
    $('#ct-r-sub').textContent=plural(l.length,'conta','contas')+(desligada(rede)?' · integração desligada':'');
    var v=$('#ct-vagas');v.innerHTML='<b>'+todas+'/'+VAGAS+'</b> vagas<i style="--p:'+Math.min(100,Math.round(todas/VAGAS*100))+'%"></i>';v.classList.toggle('cheio',!L);
    var b=$('#ct-add');b.disabled=!L;b.title=L?'':'Sem vagas livres. Aumente as vagas no seu plano.';
    var vis=l.filter(function(c){return !q||c.user.indexOf(q)>-1});
    $('#ct-linhas').innerHTML=vis.length?vis.map(linha).join(''):'<div class="ct-vazio">'+(l.length?'Nenhuma conta com esse nome.':'Nenhuma conta do '+REDES[rede]+' ainda. Use uma vaga livre abaixo.')+'</div>';
    var h='';for(var i=0;i<L;i++){
      if(i===0&&addAberto)h+='<form class="ct-livre form" id="ct-add-form" novalidate><em>@</em><input id="ct-add-user" maxlength="31" placeholder="usuario.da.conta" autocomplete="off" spellcheck="false" aria-label="Usuário da conta do '+REDES[rede]+'"><button type="button" class="ct-bt claro" data-cancela>Cancelar</button><button type="submit" class="ct-bt azul">Adicionar</button></form><p class="ct-livre-erro" id="ct-add-erro" role="alert"></p>';
      else h+='<button type="button" class="ct-livre" data-livre><span class="ct-mais-ic">'+IC.mais+'</span><span>Conectar conta</span><small>vaga livre</small></button>';}
    $('#ct-livres').innerHTML=h;
    $('.ct-mais-vagas').classList.toggle('destaque',!L);
    novas={};}

  function pinta(){fecha();if(rede)pintaRede();else pintaInteg();}

  // Navegação entre as duas telas (#tiktok, #instagram)
  // A troca de tela usa a mesma transição das páginas do painel (painel-transicoes.js),
  // e o logo da rede viaja do cartão até o título.
  function troca(){var h=location.hash.replace('#','');rede=REDES[h]?h:null;addAberto=false;
    $('#ct-integ').hidden=!!rede;$('#ct-rede').hidden=!rede;
    if(rede){$('#ct-busca-conta').value='';var lg=$('#ct-r-logo');lg.className='ct-r-logo r-'+rede;lg.innerHTML=rede==='tiktok'?IC.tiktokLogo:IC[rede];}
    pinta();var p=raiz.closest('.principal');if(p)p.scrollTop=0;}
  function vai(anima){var h=location.hash.replace('#',''),prox=REDES[h]?h:null,ant=rede;
    if(!anima||prox===ant||!document.startViewTransition||matchMedia('(prefers-reduced-motion: reduce)').matches)return troca();
    var r=prox||ant,card=$('[data-int="'+r+'"] .ct-logo'),topo=$('#ct-r-logo');
    function nome(el,v){if(el)el.style.viewTransitionName=v;}
    nome(prox?card:topo,'ct-logo');
    var t=document.startViewTransition(function(){nome(prox?card:topo,'');troca();nome(prox?topo:card,'ct-logo');});
    t.finished.then(function(){nome(card,'');nome(topo,'');},function(){nome(card,'');nome(topo,'');});}
  addEventListener('hashchange',function(){vai(true);});
  function abreRede(r){if(location.hash==='#'+r)vai(true);else location.hash=r;}
  // Login oficial do TikTok: sai do painel, entra no TikTok e volta para cá com a conta conectada.
  function conectaTT(){if(PREVIA)return toast('Na prévia não dá para conectar. Entre no Perseu com a sua conta para conectar o TikTok.');
    toast('Abrindo o TikTok…');(window.top||window).location.href='/api/auth/tiktok';}
  function abreAdd(){if(!livres())return toast('Sem vagas livres. Aumente as vagas no seu plano.');if(rede==='tiktok')return conectaTT();addAberto=true;pintaRede();var i=$('#ct-add-user');if(i)i.focus();}

  // Tela 1
  $$('.ct-abas [data-f]').forEach(function(b){b.onclick=function(){filtro=b.dataset.f;$$('.ct-abas [data-f]').forEach(function(x){x.setAttribute('aria-selected',x===b)});pintaInteg();};});
  $('#ct-busca-int').addEventListener('input',pintaInteg);
  $('#ct-ints').addEventListener('click',function(e){var b=e.target.closest('[data-abre]');if(b)return abreRede(b.dataset.abre);
    b=e.target.closest('[data-breve-bt]');if(b)return toast('A integração com o '+b.dataset.breveBt+' chega em breve. Por enquanto, os agentes publicam no TikTok e no Instagram.');
    b=e.target.closest('[data-liga]');if(!b)return;var r=b.dataset.liga;
    if(!daRede(r).length)return abreRede(r);
    var R=le(KR,{}),des=!R[r];if(des)R[r]=1;else delete R[r];grava(KR,R);pintaInteg();
    toast(des?'Integração com o '+REDES[r]+' desligada. Os agentes não publicam lá até você ligar de novo.':'Integração com o '+REDES[r]+' ligada de novo.');});

  // Tela 2
  $('[data-volta]').onclick=function(e){e.preventDefault();history.pushState('',document.title,location.pathname+location.search);vai(true);};
  $('#ct-add').onclick=abreAdd;
  $('#ct-busca-conta').addEventListener('input',pintaRede);
  $('#ct-r-menu').onclick=function(e){e.stopPropagation();if(pop&&pop.bt===this)return fecha();var d=desligada(rede);
    abre(this,'<a role="menuitem" href="'+(rede==='tiktok'?'https://www.tiktok.com':'https://www.instagram.com')+'" target="_blank" rel="noopener">'+IC.fora+'<span>Abrir o '+REDES[rede]+'</span></a>'+
      '<a role="menuitem" href="'+VIDEOS+'" target="_top">'+IC.videos+'<span>Ver vídeos</span></a><hr>'+
      '<button type="button" role="menuitem" data-op="rede">'+(d?IC.play:IC.pausa)+'<span>'+(d?'Ligar integração':'Desligar integração')+'</span></button>','menu');};
  $('#ct-livres').addEventListener('click',function(e){if(e.target.closest('[data-livre]'))return abreAdd();
    if(e.target.closest('[data-cancela]')){addAberto=false;pintaRede();}});
  $('#ct-livres').addEventListener('submit',function(e){e.preventDefault();var i=$('#ct-add-user'),u=limpo(i.value),er=$('#ct-add-erro');
    function avisa(t){er.textContent=t;i.focus();}
    if(!u)return avisa('Escreva o @ da conta.');
    if(!/^[a-z0-9._]{2,30}$/.test(u))return avisa('Use de 2 a 30 caracteres: letras, números, ponto e _.');
    if(contas().some(function(c){return chave(c.rede,c.user)===chave(rede,u)}))return avisa('@'+u+' já está nas suas contas.');
    if(!livres())return avisa('Sem vagas livres.');
    // TikTok: confere o perfil antes de guardar (uns 30 s). Instagram: só guarda, o login chega depois.
    if(rede==='tiktok'){var f=$('#ct-add-form'),r0=rede;if(f.dataset.busy)return;f.dataset.busy='1';
      $$('input,button',f).forEach(function(x){x.disabled=true});var ok=f.querySelector('[type=submit]');ok.textContent='Procurando…';
      er.classList.add('info');er.textContent='Procurando @'+u+' no TikTok. Isso leva uns 30 segundos.';
      return lePerfil(u).then(function(pf){
        var l=le(KC,[]),id='c'+Date.now().toString(36);l.push({id:id,rede:r0,user:'@'+(pf.user||u),perfil:pf});grava(KC,l);novas[id]=1;addAberto=false;if(rede===r0)pintaRede();
        toast('@'+(pf.user||u)+' conectada: '+pf.nome+', '+numero(pf.seguidores)+' seguidores.');
      },function(msg){delete f.dataset.busy;$$('input,button',f).forEach(function(x){x.disabled=false});ok.textContent='Adicionar';er.classList.remove('info');avisa(msg);});}
    var l=le(KC,[]),id='c'+Date.now().toString(36);l.push({id:id,rede:rede,user:'@'+u});grava(KC,l);novas[id]=1;addAberto=false;pintaRede();
    toast('@'+u+' foi adicionada. Clique em Conectar para entrar com a conta do '+REDES[rede]+'.');});
  $('#ct-livres').addEventListener('keydown',function(e){if(e.key==='Escape'&&addAberto){addAberto=false;pintaRede();}});
  $('#ct-livres').addEventListener('input',function(e){if(e.target.id==='ct-add-user'){var v=e.target.value.replace(/\\s|@/g,'');if(v!==e.target.value)e.target.value=v;var er=$('#ct-add-erro');if(er){er.textContent='';er.classList.remove('info');}}});

  // Lê o perfil público do TikTok (servidor -> Apify). Resolve com o perfil ou rejeita com a mensagem para mostrar.
  function lePerfil(u){
    return fetch(API_TT+'?user='+encodeURIComponent(u),{headers:{accept:'application/json'}})
      .then(function(r){return r.json().catch(function(){return {}}).then(function(j){if(!r.ok||!j.user)throw new Error(j.erro||'Não consegui ler esse perfil agora. Tente de novo.');return j;});},
            function(){throw new Error(navigator.onLine===false?'Você está sem internet.':'Não consegui falar com o TikTok agora. Tente de novo.');})
      .catch(function(e){throw e.message;});}
  // Conecta (ou atualiza) uma conta já guardada: lê o perfil e grava junto da conta.
  function conecta(c,atualizar){if(buscando[c.id])return;buscando[c.id]=1;pintaRede();
    if(!atualizar)toast('Conectando @'+c.user+'. Isso leva uns 30 segundos.');
    lePerfil(c.user).then(function(pf){delete buscando[c.id];
      var l=le(KC,[]);l.forEach(function(x){if(x.id===c.id)x.perfil=pf;});grava(KC,l);if(rede)pintaRede();
      toast(atualizar?'Dados de @'+c.user+' atualizados.':'@'+c.user+' conectada: '+pf.nome+', '+numero(pf.seguidores)+' seguidores.');
    },function(msg){delete buscando[c.id];if(rede)pintaRede();toast(msg);});}

  // Excluir: a conta some da lista e a vaga fica livre. A pedida à equipe Perseu também sai do cadastro no servidor.
  function limpaLocal(c){['KP','KG'].forEach(function(n){var k=n==='KP'?KP:KG,m=le(k,{});delete m[c.id];grava(k,m);});}
  // Confirmação própria (no lugar do confirm do navegador). Chama sim() só no botão vermelho.
  function confirma(c,o,sim){var d=document.getElementById('ct-rm');
    if(!d){d=document.createElement('dialog');d.id='ct-rm';d.className='ct-rm';d.setAttribute('aria-labelledby','ct-rm-tit');d.setAttribute('aria-describedby','ct-rm-txt');
      d.innerHTML='<div class="ct-rm-caixa"><span class="ct-rm-av" id="ct-rm-av"></span><b id="ct-rm-tit"></b><p id="ct-rm-txt"></p><small id="ct-rm-nota"></small><div class="ct-rm-bts"><button type="button" class="ct-rm-nao" value="nao">Cancelar</button><button type="button" class="ct-rm-sim" value="sim"></button></div></div>';
      document.body.appendChild(d);
      d.addEventListener('click',function(e){if(e.target===d)d.close('nao');var b=e.target.closest('button[value]');if(b)d.close(b.value);});}
    var av=d.querySelector('#ct-rm-av'),f=c.perfil&&c.perfil.foto;av.textContent='';av.classList.toggle('foto',!!f);
    if(f){var i=document.createElement('img');i.alt='';i.src=f;av.appendChild(i);}else av.textContent=(c.user.replace(/[^a-z0-9]/gi,'').charAt(0)||'?').toUpperCase();
    d.querySelector('#ct-rm-tit').textContent=o.tit;d.querySelector('#ct-rm-txt').textContent=o.txt;d.querySelector('#ct-rm-nota').textContent=o.nota||'';d.querySelector('.ct-rm-sim').textContent=o.bt;
    d.returnValue='';d.onclose=function(){d.onclose=null;if(d.returnValue==='sim')sim();};
    d.showModal();d.querySelector('.ct-rm-nao').focus();}
  function exclui(c){
    if(c.oauth)return confirma(c,{tit:'Desconectar '+c.user+'?',txt:'O Perseu deixa de publicar nesta conta do TikTok e a vaga fica livre.',nota:'Os vídeos já publicados continuam no TikTok. Dá para conectar de novo quando quiser.',bt:'Desconectar'},function(){
      fetch('/api/auth/tiktok-sair',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({open_id:c.oauth})})
        .then(function(r){if(!r.ok)throw new Error(r.status);OAUTH=OAUTH.filter(function(o){return o.id!==c.oauth});limpaLocal(c);var km='perseu:metricas:'+DONO,M=le(km,{});delete M['oauth:'+c.oauth];grava(km,M);pinta();toast(c.user+' foi desconectada. A vaga ficou livre.');})
        .catch(function(){toast('Não deu para desconectar agora. Tente de novo em instantes.');});});
    if(c.hosted)return confirma(c,{tit:'Excluir @'+c.user+'?',txt:'A equipe Perseu deixa de criar esta conta e a vaga fica livre.',bt:'Excluir conta'},function(){
      var k=chave(c.rede,c.user),X=le(KX,[]);if(X.indexOf(k)<0)X.push(k);grava(KX,X);limpaLocal(c);pintaRede();toast('@'+c.user+' foi excluída. A vaga ficou livre.');
      if(PREVIA)return;
      fetch('/api/onboarding',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({excluirConta:{rede:c.rede,handle:c.user}})})
        .then(function(r){if(!r.ok&&r.status!==404)throw new Error(r.status);})
        .catch(function(){grava(KX,le(KX,[]).filter(function(x){return x!==k}));pintaRede();toast('Não deu para excluir @'+c.user+' agora. Tente de novo em instantes.');});});
    confirma(c,{tit:'Excluir @'+c.user+'?',txt:'A conta sai da lista do Perseu e a vaga fica livre de novo.',bt:'Excluir conta'},function(){
    limpaLocal(c);grava(KC,le(KC,[]).filter(function(x){return x.id!==c.id}));pintaRede();toast('@'+c.user+' foi excluída. A vaga ficou livre.');});}

  $('#ct-linhas').addEventListener('click',function(e){var t=e.target,r=t.closest('.ct-l');if(!r)return;var c=porId(r.dataset.id);if(!c)return;
    var op=t.closest('[data-op]');
    if(op){var o=op.dataset.op;fecha();
      if(o==='ag'){var g=le(KG,{});g[c.id]=op.dataset.v;grava(KG,g);pintaRede();var a=agenteDe(c);return toast(a?a.nome+' cuida de @'+c.user+'.':'@'+c.user+' ficou sem agente.');}
      if(o==='pausa'){var P=le(KP,{}),v=!!P[c.id];if(v)delete P[c.id];else P[c.id]=1;grava(KP,P);pintaRede();return toast(v?'@'+c.user+' está ativa de novo.':'@'+c.user+' foi pausada. Os agentes não publicam nela.');}
      if(o==='copia'){var u=perfil(c);if(navigator.clipboard)navigator.clipboard.writeText(u).then(function(){toast('Link do perfil copiado.')},function(){toast(u)});else toast(u);return;}
      if(o==='tira')return exclui(c);
      if(o==='atualiza')return conecta(c,true);
      return;}
    if(t.closest('.ct-pop'))return;
    if(t.closest('[data-conecta]'))return c.rede==='tiktok'?conectaTT():toast('O login com o '+REDES[c.rede]+' chega em breve. A conta fica guardada e os vídeos esperam na fila até lá.');
    var b=t.closest('[data-ag]');
    if(b){e.stopPropagation();if(pop&&pop.bt===b)return fecha();var at=agenteDe(c);
      return abre(b,AGS.map(function(a){return '<button type="button" role="option" data-op="ag" data-v="'+escH(a.id)+'" aria-selected="'+!!(at&&at.id===a.id)+'"><i class="ct-ponto" style="--c:'+a.cor+'"></i><span>'+escH(a.nome)+'</span><i>'+IC.check+'</i></button>'}).join('')+
        '<hr><button type="button" role="option" data-op="ag" data-v="-" aria-selected="'+!at+'"><i class="ct-ponto" style="--c:#D1D5DB"></i><span>Sem agente</span><i>'+IC.check+'</i></button>','listbox');}
    b=t.closest('[data-menu]');
    if(b){e.stopPropagation();if(pop&&pop.bt===b)return fecha();var pz=pausada(c);
      return abre(b,'<a role="menuitem" href="'+escH(perfil(c))+'" target="_blank" rel="noopener">'+IC.fora+'<span>Abrir no perfil</span></a>'+
        '<a role="menuitem" href="'+VIDEOS+'" target="_top">'+IC.videos+'<span>Ver vídeos</span></a>'+
        '<button type="button" role="menuitem" data-op="copia">'+IC.link+'<span>Copiar link do perfil</span></button>'+
        (c.perfil&&c.rede==='tiktok'&&!c.oauth?'<button type="button" role="menuitem" data-op="atualiza">'+IC.play+'<span>Atualizar dados do perfil</span></button>':'')+
        (c.hosted?'':'<button type="button" role="menuitem" data-op="pausa">'+(pz?IC.play:IC.pausa)+'<span>'+(pz?'Ativar conta':'Pausar conta')+'</span></button>')+
        '<hr><button type="button" role="menuitem" class="perigo" data-op="tira">'+IC.lixo+'<span>Excluir conta</span></button>','menu');}
  });
  $('#ct-rede').addEventListener('click',function(e){var op=e.target.closest('.ct-r-acoes [data-op="rede"]');if(!op)return;fecha();
    var R=le(KR,{}),des=!R[rede];if(des)R[rede]=1;else delete R[rede];grava(KR,R);pintaRede();
    toast(des?'Integração com o '+REDES[rede]+' desligada. Os agentes não publicam lá até você ligar de novo.':'Integração com o '+REDES[rede]+' ligada de novo.');});

  // Popovers: um aberto por vez
  function fecha(){if(!pop)return;pop.el.remove();pop.bt.setAttribute('aria-expanded','false');pop=null;}
  function abre(bt,html,role){fecha();var w=document.createElement('div');w.className='ct-pop';w.setAttribute('role',role);w.innerHTML=html;bt.parentNode.appendChild(w);
    bt.setAttribute('aria-expanded','true');pop={el:w,bt:bt};var f=w.querySelector('[aria-selected=true]')||w.querySelector('a,button');if(f)f.focus();}
  document.addEventListener('click',function(e){if(pop&&!pop.el.contains(e.target)&&!pop.bt.contains(e.target))fecha();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&pop){var b=pop.bt;fecha();b.focus();return;}
    if(pop&&(e.key==='ArrowDown'||e.key==='ArrowUp')){var it=$$('a,button',pop.el),k=it.indexOf(document.activeElement);e.preventDefault();it[(k+(e.key==='ArrowDown'?1:-1)+it.length)%it.length].focus();}});
  addEventListener('storage',function(e){if([KC,KP,KG,KR,KX].indexOf(e.key)>-1)pinta();});
  vai();
  // Volta do login do TikTok (/api/auth/tiktok/callback): avisa o resultado e limpa o endereço.
  var vt=new URLSearchParams(location.search).get('tiktok');
  if(vt){toast({ok:'Conta do TikTok conectada.',repetida:'Essa conta do TikTok já estava conectada. Para adicionar outra, entre nela em tiktok.com neste navegador e clique em Conectar conta de novo.',limite:'Seu plano não tem vaga para outra conta. Desconecte uma ou mude de plano na página Planos.',cancelado:'Você cancelou o login no TikTok. Nada foi conectado.',config:'A conexão com o TikTok ainda não está configurada no servidor.',erro:'Não deu para conectar o TikTok agora. Tente de novo.'}[vt]||'Não deu para conectar o TikTok agora.',vt==='repetida'?12000:0);
    history.replaceState(null,document.title,location.pathname+location.hash);}
})();
</script>`;

  return { html, css, js, total: pedidas.length };
}

module.exports = { paginaContas };
