/*
 * TuneForge CSS class compatibility layer.
 * Semantic aliases are derived from the public Spicetify CLI css-map.json.
 * Spotify's runtime class hashes change; StarryNight targets semantic aliases.
 */
(function () {
  'use strict';
  var T = window.TuneForge || (window.TuneForge = {});
  var aliases = {"Root__top-container":["EBaYbNDGXQwyHfWHwQvJ","POZtIm1wHFiwlxZY5i0a","ZQftYELq0aOsg6tPbVbV","iRGr6yO6lPcAKUoT","zXqmJUq4Orp0Adt90GGA","bokji1jrN2MBe7RA0384","LiEjwLua6RNBCvlysAT2"],"Root__globalNav":["bQetA_KiP9n0DQVcGa7m","nRSfonXHVr6utXYgk2Ui","qPaMr9Jzt0_Doy3C","wgtzoAN2iFV0pENAqJko","wp7mZFPzV7Qmo51F0NA_","xm_MX36sF5lGrSsRDUeG","rLb4jRJmAjuDMN1b9Atw","Ho539Cb0LwVdYEIDfHCW"],"Root__nav-bar":["BdcvqBAid96FaHAmPYw_","PIP22o58Crv8RXY4wB2o","WBFaUw_oOfN2m4aTxggt","vEHGULrufZMHBNrp","bQsutxbyIOatthweRHfK","yQCyOSVcMCen_NJKPHB6"],"Root__right-sidebar":["LtqMCWXd5Nkemkym","OTfMDdomT5S7B5dbYTT8","VcWsGHoYggFHIgkGBb63","lAtoMFm8vg4yAlGztUxI","AOAgML4d2nmdGZhmu3QM","tDwxpCRHu3TEG0d_5KfE","s8fIIxwITjOk1aFOxhPv"],"Root__now-playing-bar":["JG5J9NWJkaUO9fiKECMA","YdGOYWQYr6kqh7KU","f9pLH3HRZQxdDLzNqKjE","itzKVxWhS4n59fp_KIVc","z0qdvwslOFVOAihShLIq","L5dM7nzQpMJtRkvZZBZL","XvuTwlgQRqJ5NnVLN9ZH"],"Root__main-view":["B0fBZOXNHNc2YVYO","R1kU6b2KxZc8FWfbYf3m","HD6RiDXIzzF9i4Bx26AE","jEMA2gVoLgPQqAFrPhFw","nIxkUlXD1B9kghGyVJ6y","bTgBWvuzt0s_dQWLj2OL","kqeAXHJzFfJ_27frg58J"],"main-topBar-background":["N1BHSZD2BszRAq4J","PfgTAe4hVhuNFZRuuKQG","T1xI1RTSFU7Wu94UuvE6","VF3uvIAJTYAgTCYhK9Hc","NG0KBybUCTo8_SxXHF3N","Ac2raqVCOQ_HYbbCkBAP","B_NENXC7AHTEKsYhv3qv","dtiw0OaK6989RIhzPa0d"],"main-trackList-trackListRow":["AWIrTV2Lx3pp211jnrfX","GzWlvg0xI8IJiSoY","IjYxRc5luMiDPhKhZVUH","UhOLa3blz2xoAxM2vRwz","h4HgbO_Uu1JYg5UGANeQ","OJ5cWLDrUtmvvt79mGNM","h3nJTxxmxIYRP5Aft1CC","xwwlUJUZLpjPnZByq04Y","bznG9_8RunWlZrurmZ_z"],"main-playPauseButton-button":["vnCew8qzJq3cVGlYFXRI"],"main-nowPlayingBar-container":["GD2gbRtcs5dOjMGAM_Y4","Q2n2bdBXy28oQWoC","fFvsrUhS_NiwbMFmj0fB","iSRS94_cCqyXK6cTi_X0","yglmI5m3fCc8baD1Kwdw","mVSLKZkwnO0_WV_VDD3e","n6XE6JL2UDeFogzbLcNC","qEDMggbdvFQOvRAwmrIT"],"main-nowPlayingBar-nowPlayingBar":["BfMk993iHPAQspwtvFRz","DLwH4stkW06ZbHFstpq0","MXhGeOdiXGYlGOiX","OCY4jHBlCVZEyGvtSv0J","ouYyNOTVNjB7U4QTWD1G","udArIAqnfUQPQew2VAns","cW4mdx7MbdsSDVOh4yFl","iuUVHEu5S9rRkc0zz0Hq"],"main-nowPlayingBar-center":["E526E3G50lCRjDpGVG5B","El3q6p3dX2yPehnngMba","P4eSEARM2h24PZxMHz1T","bGZUhy7AJlUgdvzB","sVv2OQORCQ4kf6iKfUTF","wksjtnTlBDAOxoTFHZbz","rSRNVahRTJPSREItfKbj","g1JESJMcieNsGs8YA91M"],"main-nowPlayingBar-left":["KkmXuF5h8DmzQUwGhT2u","OgkbKIVYE_mrNpYESylB","ZJCXNvTeX4pAS9rt","iAGZQR0R6RZq3LNmtQaQ","snFK6_ei0caqvFI6As9Q","Qa9YdzEBC1vlZDIEuJCL","hvPltcX1Of4QRX6ymIPO","Xaz3TDhhjakUcSaES5TR"],"main-nowPlayingBar-right":["S_MKpXvc3UwY8ZHX","Y6soMMBElF7EQDbJv8Xb","dmD4SgFlo2B3x2OEAjGL","jOKLc29vP0Bz1K0TsDtX","pLifNBuHRY8cZkZyEqwL","GlZwbqNXmn_Y8yyLJiJh","P7V7BLPw5oupbrDHSbT_","kUn_OZBjLN9zTu7bcgSg"],"main-nowPlayingBar-extraControls":["NClDR4CG_J8nuqy2uGn9","ZE1izqUXMGrARFkC8mEA","gCt8gWYAxj83pLHYhMoN","mwpJrmCgLlVkJVtWjlI1","vfI4ba4_zTQuZC5K","oqNKUl1wM7vavZeQ2s1V","vQrn40NmmpeUfmOfgxeo"],"main-nowPlayingWidget-coverArt":["BFR9Zt3zpL8BATBMiwQB","juCqgHeBZkAuaFifkKtx","lZCogpVJ9VYr762A","vBMZGgINJ_BbsQM82LhK","Yt141XJk6mRJLom30JFp","RaU_qqM3j6ebjTSxszQE","jWw6C9Ep5BHAoh3G4UWQ"],"main-nowPlayingWidget-coverArtContainer":["FyKX_3VME_oKotEj","HD9s7U5E1RLSWKpXmrqx","JYpscJv61gVyxuchsNu1","sb59T76Xcd92L_RhBcdz","ar_EqL2QE56qHRlOjjRL","gl_npVIQm1UkxGs7QL5c","NoBYFcN1rzcvsa9Lxk_0"],"main-nowPlayingWidget-nowPlaying":["LKeZSkjuHZ24rWntc9KF","OhVah4L2N7DWZ8VnPhea","deomraqfhIAoSB3SgXpu","dqWyEouuQRo9mcQA","jM1Qwkwubmsi4rlXWWUY","PhuxljqgRJZ5gkQfMGM3","HhS1_4VpaQeonPfCwsWH","XQslIrb_llPUT81TqFnT","nH2R2U626Rdlv05YEt09"],"main-coverSlotCollapsed-container":["GQ5_gIWzIqAfBdmQm8yJ","VeRM5WDIEoz7GcxE","cOaOhDavcy4wvE4llkwl","dcKp2zS_PorNJhI84N9O","rVxzkDirgkuRPv5V1HYF","oNu3KBFEE_o_JlSaxvdW","JTX4m0MfV5NaIrbLWFIg","liEz6DUpQtMtsiYgxHiw"],"main-coverSlotCollapsed-expandButton":["DUONoWRlKBDq3Ob0DXda","_9sCL61nGvQFXv2u02jXw","qWcH8e2laY9sYOuCsOAx"],"main-tag-container":["kpGMQq1KFz620g_BD_dS"],"main-actionBarBackground-background":["CoLO4pdSl8LGWyVZA00t","Ne2ZT1jAZDkjpgsF","PkOz5g82CaoKk1J3GX0e","us5p2PlqI8IJvxWYakKj","IA4iGG9XYovF8ZeEsq8A","M7ECcaA17LC8UqL2GKVD","IfBZ5VdI_2nwDMl4H6Yh","sxMpFt17cJVTesE9u6fX"],"main-entityHeader-backgroundColor":["Emh6sVCoQHM3KQ4_","LzVINwqiLdMt_bgS5psf","NIEO4GCY9P49NrtTWlhP","PeLrpasyfBW8ql_bmoAi","WDUGUzfqySzWZXbHg0mP","XVz4BMGP5zAEE5p90mYK","gHImFiUWOg93pvTefeAD","jPP351nft5MI4inH","e1NRR9_lRgRwafa1esSw","SZZaGSgPlvbMy6EmCYPy","kMUtWcOMOZmCWTMAc_gu","uP1rcUSIWCFaOZaoH0ZG","hbNOZbHD3bPL3OcHQWNn","V7ICuEr1ZBtemPGKXeZb","QqprhKqwqIsC3c9SIKOE"],"main-entityHeader-overlay":["I0bVSxvqA3rm5HvciMap","dhq75ObRGjfBoBlz6clW","ehHB7Xk2_FPwYofqZ9k2","ljaAbgp9aszmdTGe","xYgjMpAjE5XT05aRIezb","yhlH4Dsjqw56Z58EOwvQ","uUrwzgxT0uv5kJSygl8V","nfBy1HoO33kgPOyEc3WZ","huL1DwMxKXMSuoZ02LmZ"],"main-entityHeader-gradient":["XUwMufC5NCgIyRMyGXLD","k2I8B0MzXkAJ6_s8okM7","sv5suqIPUwjgUF_BzM41"],"main-yourLibraryX-entryPoints":["EZFyDnuQnx5hw78phLqP","LzEeFRy7mTU6vYkC","OR9izNpUGviUYBP_yQR2","lHJd4oSttKLxkxuoZ0Lr","xRfCAvFW8cYm6at0bIng","jpHQLr33ZT5pJGBVFmjJ","u3xv0vOK9EJmOplXOrhG","sLuHYeDTjzxOqDrUMe7I"],"main-home-homeHeader":["HnVkTECZ2a98QALFTkdq","HsbczDqu9qjcYr7EIdHR","Q7ciR0kAsukiCprc","S4OmZ_IZexmZ5dasPqW5","kflHPd1wGLg8GjJjmpc6","dqwQhIudKoD98eWJzj5E","kMaYBahSBLOnErF7DLR2","_ddPhxHdxmpT13IbjTmr"],"main-home-filterChipsSection":["aBTcK0jHBextE7fGnKiw","hIFR8WDm_54EEIa1gwpC","kRkvH3JcI5sYgH6J","rX_OmqCngvY5ZCoYBZgb","goKxWei7aIJdA857U744","yKCAvGVbd6TgspV2YaTf","xCEkyVpabf3oVGmFQVej","mdoyl18mLQqK77IPy1wh"],"playlist-playlist-playlistContent":["LUXUp8VNfbIoaJCl","YdoIqRxigDKvBm7a7GSq","rezqw3Q4OEPB1m4rmwfw","yLg7GI3umuhVYx7GBNWt","KiLYXau_zZC4Y6HztjLZ","AJoN_5gn82ApfBFE8LbC","t_mbBtGZ5QtvpsVNOtOj","up9kY30c8PUzNmHSWMsd"],"lyrics-lyrics-background":["L9xhJOJnV2OL5Chm3Jew","RFThkjLuWfPUO9shrMOZ","nIWoY9ePLgi1am10","o4GE4jG5_QICak2JK_bn"]};
  var reverse = Object.create(null);
  Object.keys(aliases).forEach(function (semantic) {
    aliases[semantic].forEach(function (hashed) { reverse[hashed] = semantic; });
  });
  var mapped = 0;
  var reported = false;
  var missingTimer = window.setTimeout(function () {
    if (!reported && T.mark) T.mark('cssmap:NO-MATCH');
  }, 12000);
  function reportMatches() {
    if (!reported && mapped > 0) {
      reported = true;
      window.clearTimeout(missingTimer);
      if (T.mark) T.mark('cssmap:aliases-' + mapped);
    }
  }
  function mapElement(el) {
    if (!el || el.nodeType !== 1 || !el.classList) return;
    var list = el.classList;
    for (var i = 0; i < list.length; i++) {
      var semantic = reverse[list[i]];
      if (semantic && !list.contains(semantic)) {
        list.add(semantic);
        mapped++;
      }
    }
  }
  function scan(node) {
    if (!node) return;
    if (node.nodeType === 1) {
      mapElement(node);
      if (node.querySelectorAll) {
        var children = node.querySelectorAll('[class]');
        for (var i = 0; i < children.length; i++) mapElement(children[i]);
      }
    } else if (node.nodeType === 9 && node.documentElement) {
      scan(node.documentElement);
    }
  }
  function start() {
    scan(document.documentElement);
    if (window.MutationObserver && document.documentElement) {
      var observer = new MutationObserver(function (records) {
        records.forEach(function (record) {
          if (record.type === 'attributes') mapElement(record.target);
          else for (var i = 0; i < record.addedNodes.length; i++) scan(record.addedNodes[i]);
        });
        reportMatches();
      });
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      });
    }
    if (T.mark) T.mark('cssmap:watching');
    reportMatches();
  }
  if (document.documentElement) start();
  else document.addEventListener('DOMContentLoaded', start, { once: true });
})();
