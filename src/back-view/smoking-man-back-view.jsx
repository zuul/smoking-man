/*
 * Smoking Man - Back view (smoking-man-back-view.jsx)
 * Copyright (c) 2026 Salustiano Silva. Licença MIT (ver LICENSE no projeto
 * smoking-man).
 *
 * Cria no After Effects uma composição com um boneco simples (preto, com
 * contorno branco), de costas. O braço direito — à direita de quem vê — leva
 * o cigarro à boca, fica um momento a fumar e afasta-o, em ciclo contínuo. A
 * boca está do lado de lá da cabeça: a mão desaparece atrás dela, a ponta
 * acesa do cigarro espreita ao lado e o fumo sobe por trás da cabeça.
 *
 * Como correr: File > Scripts > Run Script File... e escolher este ficheiro.
 * Requer After Effects CC 2019 (16.0) ou mais recente.
 *
 * A geometria é a da Front view espelhada, com os braços, o cigarro e o fumo
 * atrás do corpo. O cotovelo e a mão interpolam entre a pose de repouso e a
 * pose da boca, cada um no seu arco; o filtro cai exatamente nos lábios. Para
 * afinar, mudam-se os parâmetros abaixo e volta-se a correr o script: é
 * criada uma composição nova já com as alterações.
 */
(function () {

    // ============================ Parâmetros ============================

    var COMP = { nome: "Smoking Man - Back view", largura: 1920, altura: 1080, fps: 25, duracao: 12 };

    var COR = {
        fundo:     [0.16, 0.18, 0.21],
        corpo:     [0, 0, 0],
        contorno:  [1, 1, 1],
        papel:     [0.96, 0.96, 0.93],
        filtro:    [0.85, 0.57, 0.30],
        brasa:     [0.75, 0.22, 0.06],
        brasaViva: [1.00, 0.70, 0.18],
        fumo:      [0.90, 0.90, 0.90]
    };

    var TRACO = 44;      // espessura dos braços e das pernas (px)
    var CONTORNO = 6;    // espessura do contorno branco (px)

    // Ciclo, em segundos: parado até SOBE, a subir até CHEGA, a fumar até
    // SAI, a descer até POUSA e parado até ao fim do CICLO.
    var CICLO = 6, SOBE = 1.2, CHEGA = 2.2, SAI = 3.4, POUSA = 4.4;

    // Geometria, em px a partir do centro da composição (y cresce para baixo).
    // De costas, o lado direito do boneco fica à direita de quem vê.
    var CABECA = { centro: [0, -295], raio: 62 };
    var TRONCO = { centro: [0, -72], tamanho: [150, 270], raio: 52 };
    var PERNAS = [
        [[-35, 30], [-45, 384], [-66, 384]],
        [[35, 30], [45, 384], [66, 384]]
    ];
    var BRACO_ESQ = [[-80, -178], [-110, -48], [-112, 100]];  // à esquerda de quem vê, parado

    var OMBRO = [80, -178];
    var COTOVELO_REPOUSO = [110, -48];
    var COTOVELO_BOCA = [112, -105];    // mais perto do ombro: o braço aponta para longe de quem vê
    var ARCO_COTOVELO = 25;             // quanto o cotovelo abre para fora no caminho
    var MAO = { raio: 27, abaixo: 18 };  // a mão fica abaixo do cigarro, que segura entre os dedos
    var REPOUSO = [124, 86];            // onde os dedos seguram o cigarro entre fumaças
    var LABIOS = [14, -256];            // onde fica o filtro enquanto fuma (canto da boca, atrás da cabeça)
    var ARCO = 20;                      // quanto o caminho da mão curva para fora

    var CIGARRO = { comprimento: 95, atras: 14, grossura: 10, filtro: 18, brasa: 10 };
    var ANG_REPOUSO = 40, ANG_BOCA = 15;   // inclinação do cigarro, em graus (0 = para a direita)

    // deriva: px/s para o lado do fumo da ponta. A baforada sai de `origem` (a
    // boca, atrás da cabeça) na direção angBaforada, em graus: de costas, sobe
    // por trás da cabeça e só se vê quando aparece por cima dela.
    var FUMO = { particulas: 18, vida: 3, baforadas: 7, vidaBaforada: 2.2, desfoque: 7, deriva: 10, origem: [0, -256], angBaforada: -90 };

    // ======================= Biblioteca das expressões =======================
    // Partilhada por todas as expressões, para que braço, cigarro e fumo
    // calculem exatamente o mesmo movimento.

    function v2(p) { return "[" + p[0] + "," + p[1] + "]"; }
    function v3(c) { return "[" + c[0] + "," + c[1] + "," + c[2] + "]"; }

    var LIB = [
        "var P=" + CICLO + ",T1=" + SOBE + ",T2=" + CHEGA + ",T3=" + SAI + ",T4=" + POUSA + ";",
        "var S=" + v2(OMBRO) + ",ER=" + v2(COTOVELO_REPOUSO) + ",EB=" + v2(COTOVELO_BOCA) + ",R=" + v2(REPOUSO) + ",LB=" + v2(LABIOS) + ";",
        "var ARCO=" + ARCO + ",ARCO_COT=" + ARCO_COTOVELO + ",MB=" + MAO.abaixo + ",AR=" + ANG_REPOUSO + ",AB=" + ANG_BOCA + ",CC=" + CIGARRO.comprimento + ",CA=" + CIGARRO.atras + ";",
        // arranque e travagem suaves
        "function ez(x){x=Math.max(0,Math.min(1,x));return x<0.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2;}",
        "function cyc(t){return ((t%P)+P)%P;}",
        // 0 = mão em repouso, 1 = cigarro na boca
        "function prog(t){var c=cyc(t);if(c<T1)return 0;if(c<T2)return ez((c-T1)/(T2-T1));if(c<T3)return 1;if(c<T4)return 1-ez((c-T3)/(T4-T3));return 0;}",
        "function rad(g){return g*Math.PI/180;}",
        "function dir(a){return [Math.cos(a),Math.sin(a)];}",
        "function pt(o,u,k){return [o[0]+u[0]*k,o[1]+u[1]*k];}",
        "function ang(t){return rad(AR+(AB-AR)*prog(t));}",
        // de A para B ao longo de s, com um arco de b px para o lado
        "function arco(A,B,s,b){var dx=B[0]-A[0],dy=B[1]-A[1],l=Math.sqrt(dx*dx+dy*dy),k=Math.sin(Math.PI*s)*b;return [A[0]+dx*s-dy/l*k,A[1]+dy*s+dx/l*k];}",
        // onde os dedos seguram o cigarro: de REPOUSO até junto à boca
        "function alvo(t){return arco(R,pt(LB,dir(rad(AB)),CA),prog(t),ARCO);}",
        "function mao(t){var a=ang(t);return pt(alvo(t),[-Math.sin(a),Math.cos(a)],MB);}",
        "function cotovelo(t){return arco(ER,EB,prog(t),ARCO_COT);}",
        // o braço: [ombro, cotovelo, mão]
        "function braco(t){return [S,cotovelo(t),mao(t)];}",
        // cigarro: f = ponta do filtro, p = ponta acesa, u = direção
        "function cig(t){var G=alvo(t),u=dir(ang(t));return {f:pt(G,u,-CA),p:pt(G,u,CC-CA),u:u};}",
        // 0 a 1: a brasa aviva enquanto fuma
        "function acesa(t){var c=cyc(t);return Math.min(ez((c-T2-0.1)/0.4),1-ez((c-T3)/0.6));}"
    ].join("\n");

    function expr(corpo) { return LIB + "\n" + corpo; }

    // ============================ Construção ============================

    function zeros(n) { var z = []; for (var i = 0; i < n; i++) { z.push([0, 0]); } return z; }

    function grupo(dentro, nome) {
        var g = dentro.addProperty("ADBE Vector Group");
        g.name = nome;
        return g;
    }
    function itens(g) { return g.property("ADBE Vectors Group"); }
    function opacidade(g) { return g.property("ADBE Vector Transform Group").property("ADBE Vector Group Opacity"); }

    function caminho(dentro, pontos, expressao) {
        var p = dentro.addProperty("ADBE Vector Shape - Group").property("ADBE Vector Shape");
        if (expressao) {
            p.expression = expressao;
        } else {
            var s = new Shape();
            s.vertices = pontos;
            s.inTangents = zeros(pontos.length);
            s.outTangents = zeros(pontos.length);
            s.closed = false;
            p.setValue(s);
        }
    }
    function circulo(dentro, centro, diametro, exprCentro) {
        var e = dentro.addProperty("ADBE Vector Shape - Ellipse");
        e.property("ADBE Vector Ellipse Size").setValue([diametro, diametro]);
        var pos = e.property("ADBE Vector Ellipse Position");
        if (exprCentro) { pos.expression = exprCentro; } else { pos.setValue(centro); }
        return e;
    }
    function retangulo(dentro, centro, tamanho, raio) {
        var r = dentro.addProperty("ADBE Vector Shape - Rect");
        r.property("ADBE Vector Rect Size").setValue(tamanho);
        r.property("ADBE Vector Rect Position").setValue(centro);
        r.property("ADBE Vector Rect Roundness").setValue(raio);
    }
    function traco(dentro, cor, largura, ponta) {
        var s = dentro.addProperty("ADBE Vector Graphic - Stroke");
        s.property("ADBE Vector Stroke Color").setValue(cor);
        s.property("ADBE Vector Stroke Width").setValue(largura);
        s.property("ADBE Vector Stroke Line Cap").setValue(ponta || 2); // 1 = reta, 2 = redonda
        s.property("ADBE Vector Stroke Line Join").setValue(2);         // junta redonda
        return s;
    }
    function preenchimento(dentro, cor) {
        var f = dentro.addProperty("ADBE Vector Graphic - Fill");
        f.property("ADBE Vector Fill Color").setValue(cor);
        return f;
    }
    function desfocar(cam, quanto) {
        try {
            var fx = cam.property("ADBE Effect Parade").addProperty("ADBE Gaussian Blur 2");
            fx.property("ADBE Gaussian Blur 2-0001").setValue(quanto);
        } catch (e) { /* sem desfoque, o fumo fica só mais nítido */ }
    }

    // Desenha a mesma forma duas vezes: por baixo, branca e mais larga (o
    // contorno); por cima, preta. As partes que se tocam fundem-se numa só
    // silhueta, sem riscos nas articulações.
    function silhueta(cam, membros, formas) {
        var raiz = cam.property("ADBE Root Vectors Group");
        var passos = [
            { nome: "Preenchimento", cor: COR.corpo, extra: 0 },
            { nome: "Contorno", cor: COR.contorno, extra: 2 * CONTORNO }
        ];
        for (var i = 0; i < passos.length; i++) {
            var passo = itens(grupo(raiz, passos[i].nome));
            if (membros) {
                var m = itens(grupo(passo, "Membros"));
                membros(m);
                traco(m, passos[i].cor, TRACO + passos[i].extra);
            }
            if (formas) {
                var f = itens(grupo(passo, "Formas"));
                formas(f);
                preenchimento(f, passos[i].cor);
                if (passos[i].extra > 0) { traco(f, passos[i].cor, passos[i].extra); }
            }
        }
    }

    app.beginUndoGroup(COMP.nome);
    try { app.project.expressionEngine = "javascript-1.0"; } catch (e) { /* versões antigas */ }

    var comp = app.project.items.addComp(COMP.nome, COMP.largura, COMP.altura, 1, COMP.duracao, COMP.fps);
    comp.bgColor = COR.fundo;

    // Cada camada nova fica por cima das anteriores: cria-se de trás para a frente.
    function camada(nome) {
        var c = comp.layers.addShape();
        c.name = nome;
        return c;
    }

    // 1. Baforada: fumo que sai da boca logo depois de afastar o cigarro, por
    // trás da cabeça.
    var bafo = camada("Fumo da boca");
    var rb = bafo.property("ADBE Root Vectors Group");
    for (var k = 0; k < FUMO.baforadas; k++) {
        var PB = "var k=" + k + ",K=" + FUMO.baforadas + ",VB=" + FUMO.vidaBaforada + ",BO=" + v2(FUMO.origem) + ",AF=" + FUMO.angBaforada + ",x=cyc(time-(T3+0.3+k*0.09));";
        var gb = grupo(rb, "Baforada " + (k + 1));
        var eb = circulo(itens(gb), null, 10,
            expr(PB + "var d=100*(1-Math.exp(-2.6*x))+18*x,u=dir(rad(AF+(k-(K-1)/2)*6));[BO[0]+u[0]*d,BO[1]+u[1]*d-22*x];"));
        eb.property("ADBE Vector Ellipse Size").expression = expr(PB + "var s=10+70*Math.min(1,x/VB);[s,s];");
        preenchimento(itens(gb), COR.fumo);
        opacidade(gb).expression = expr(PB + "x>VB?0:Math.min(x/0.15,1)*(1-x/VB)*45;");
    }
    desfocar(bafo, FUMO.desfoque);

    // 2. Fumo que sobe da ponta do cigarro, do lado de lá do boneco
    var fumo = camada("Fumo do cigarro");
    var rf = fumo.property("ADBE Root Vectors Group");
    for (var i = 0; i < FUMO.particulas; i++) {
        var PF = "var N=" + FUMO.particulas + ",V=" + FUMO.vida + ",i=" + i + ",DV=" + FUMO.deriva + ",f=((time+i*V/N)%V+V)%V;";
        var gp = grupo(rf, "Fumo " + (i + 1));
        var ep = circulo(itens(gp), null, 10,
            expr(PF + "var o=cig(time-f).p,w=3+12*f/V;[o[0]+DV*f+w*Math.sin(f*2.4+i*0.7),o[1]-58*f];"));
        ep.property("ADBE Vector Ellipse Size").expression = PF + "var s=9+40*f/V;[s,s];";
        preenchimento(itens(gp), COR.fumo);
        opacidade(gp).expression = PF + "Math.min(f/0.4,1)*(1-f/V)*32;";
    }
    desfocar(fumo, FUMO.desfoque);

    // 3. Braço direito, atrás do corpo: o caminho ombro-cotovelo-mão vem da expressão
    silhueta(camada("Bra\u00e7o direito"),
        function (g) { caminho(g, null, expr("createPath(braco(time),[],[],false);")); },
        function (g) { circulo(g, null, 2 * MAO.raio, expr("mao(time);")); });

    // 4. Cigarro, junto à mão e atrás do corpo
    var rc = camada("Cigarro").property("ADBE Root Vectors Group");
    var CG = "var g=cig(time);";

    var brasa = itens(grupo(rc, "Brasa"));
    caminho(brasa, null, expr(CG + "createPath([pt(g.p,g.u,-" + CIGARRO.brasa + "),g.p],[],[],false);"));
    traco(brasa, COR.brasa, CIGARRO.grossura, 1).property("ADBE Vector Stroke Color").expression =
        expr("var a=acesa(time),c0=" + v3(COR.brasa) + ",c1=" + v3(COR.brasaViva) + ";" +
             "[c0[0]+(c1[0]-c0[0])*a,c0[1]+(c1[1]-c0[1])*a,c0[2]+(c1[2]-c0[2])*a,1];");

    var filtro = itens(grupo(rc, "Filtro"));
    caminho(filtro, null, expr(CG + "createPath([g.f,pt(g.f,g.u," + CIGARRO.filtro + ")],[],[],false);"));
    traco(filtro, COR.filtro, CIGARRO.grossura, 1);

    var papel = itens(grupo(rc, "Papel"));
    caminho(papel, null, expr(CG + "createPath([g.f,g.p],[],[],false);"));
    traco(papel, COR.papel, CIGARRO.grossura, 1);

    var contornoCig = itens(grupo(rc, "Contorno"));
    caminho(contornoCig, null, expr(CG + "createPath([pt(g.f,g.u,-2),pt(g.p,g.u,2)],[],[],false);"));
    traco(contornoCig, COR.corpo, CIGARRO.grossura + 5, 1);

    var gBrilho = grupo(rc, "Brilho");
    var eBrilho = circulo(itens(gBrilho), null, 20, expr("cig(time).p;"));
    eBrilho.property("ADBE Vector Ellipse Size").expression = expr("var s=12+12*acesa(time);[s,s];");
    preenchimento(itens(gBrilho), COR.brasaViva);
    opacidade(gBrilho).expression = expr("acesa(time)*45;");

    // 5. Braço esquerdo, parado, à esquerda de quem vê
    silhueta(camada("Bra\u00e7o esquerdo"),
        function (g) { caminho(g, BRACO_ESQ); },
        function (g) { circulo(g, BRACO_ESQ[BRACO_ESQ.length - 1], 2 * MAO.raio); });

    // 6. Corpo, por cima de tudo: cabeça, tronco e pernas
    silhueta(camada("Corpo"),
        function (g) { for (var i = 0; i < PERNAS.length; i++) { caminho(g, PERNAS[i]); } },
        function (g) {
            circulo(g, CABECA.centro, 2 * CABECA.raio);
            retangulo(g, TRONCO.centro, TRONCO.tamanho, TRONCO.raio);
        });

    comp.openInViewer();
    app.endUndoGroup();

})();
