/* Hand-drawn interface symbols in a 48-unit box. */
const iconCache=new Map();
function symbol(name) {
  if(iconCache.has(name))return iconCache.get(name);
  const canvas=surface(144,144);
  const c=canvas.getContext('2d');
  c.scale(3,3);c.lineCap='round';c.lineJoin='round';
  const ink='#13243c',paper='#fff1c3',gold='#ffcd64',white='#fff8e5';
  const pair=(a,b)=>linear(c,11,4,32,45,a,b);
  const metal=linear(c,8,2,31,44,'#fff9a9','#ffca44','#ee8224');
  const red=pair('#ffaf64','#e63d35'),cyan=pair('#abfff2','#24a7ba');
  const P=(d,fill,w=2.1,color=ink)=>stroke(c,d,color,w,fill);
  const L=(d,color=white,w=3)=>stroke(c,d,color,w);
  const O=(x,y,r,fill,color=ink,w=2)=>oval(c,x,y,r,r,fill,color,w);
  const shine=(x,y,r)=>sparkle(c,x,y,r,white,.23);
  const letter=name=>{
    P('M6 10 L28 5 L41 10 L42 37 L20 44 L6 38 Z',pair('#dc7d32','#772d2d'));
    P('M9 9 L29 4 L42 9 L21 16 L6 11 Z',paper);
    P('M20 15 L41 9 L41 38 L20 44Z',name==='guide'?cyan:metal);
    L('M10 13 L10 36 M16 15 L16 38',gold,1.8);
    L('M24 41 L24 47 L28 44 L32 45 L32 38','#dc3837',2.4);
  };
  switch(name) {
    case 'letter':
      P('M3 11 H45 V38 H3Z',pair('#fffbd6','#ffb354'));
      P('M4 37 L24 21 L44 37Z',paper,1.7,'#a76032');
      P('M3 11 L24 28 L45 11Z',paper,2,'#8d4925');
      O(24,26,6,red,'#75252a',1.6);shine(24,26,4);break;
    case 'island':
      P('M4 34 Q24 25 44 34 L41 41 Q19 46 6 41Z',cyan);
      P('M9 17 H38 V36 H9Z',pair('#fff2b4','#f59f50'));
      P('M4 22 L23 4 L44 22 L36 24 L23 14 L11 24Z',red);
      P('M20 36 V25 H28 V36Z','#345478',1.6);
      L('M4 38 L14 39 M34 38 H42',white,2);break;
    case 'duet':
      P('M14 32 V12 L40 6 V30 H35 V15 L19 19 V33Z',metal);
      O(11,34,8,metal);O(32,30,8,cyan);shine(6,26,4);break;
    case 'coin':
      O(24,24,20.4,metal,ink,2.2);O(24,24,15.3,pair('#ffa62a','#ffdb59'),'#d27a1c',2);
      O(24,23,13.8,null,'#ffea6f',1.6);
      P('M23 11 Q24 22 34 24 Q26 26 24 36 Q21 26 13 24 Q22 22 23 11',paper,1.1,'#e59229');
      shine(11,11,7);break;
    case 'guide':
      letter(name);
      P('M26 26 Q30 20 36 23 Q36 30 29 31 L25 34Z',paper,1.6);
      O(33.4,25.2,1.2,ink,null);
      shine(11,12,5);break;
    case 'notes':
      P('M10 7 Q10 4 14 4 H37 Q42 4 42 9 H35 V37 L30 42 H5 Q10 42 10 36 Z',pair('#fff7cb','#e59e56'));
      P('M3 35 H26 Q27 45 32 41 H9 Q3 41 3 35Z',pair('#ffe29e','#d07138'));
      L('M16 14 H29 M16 21 H25 M16 27 H22','#a65a31',2.1);
      O(32,31,9,red);O(32,31,5.7,null,'#ffd67a',1.7);
      P('M32 26 L34 30 L37 31 L33 33 L32 36 L30 33 L27 31 L31 30Z',gold,0);
      L('M28 39 L26 45 L31 42 L34 46 L36 39','#e75036',2.4);break;
    case 'pack':
    case 'shop':
      L('M18 10 Q17 1 25 3 Q32 3 31 10',ink,6);
      L('M18 10 Q17 1 25 3 Q32 3 31 10','#e0823a',2);
      P('M9 23 Q1 23 3 37 L11 39 M39 23 Q46 23 45 37 L37 39',cyan);
      P('M9 13 Q8 8 23 8 Q39 8 39 15 L41 39 Q41 44 24 44 Q8 44 7 39Z',pair('#da8d3f','#8b4633'));
      P('M7 15 Q8 6 24 7 Q41 7 41 15 V23 Q24 32 7 23Z',pair('#ffda64','#df7c27'));
      P('M14 31 H34 V39 H14Z',red,1.5);L('M20 13 V30 M29 13 V30','#9b4e31',3);
      P('M18 21 H30 V29 H18Z',metal,1.6);O(24,24.5,1.6,ink,null);shine(12,10,4.2);break;
    case 'travel':
    case 'compass':
      O(24,7,5,metal);O(24,25,19,metal);O(24,25,15,pair('#2a90a0','#133865'),'#663624',1.8);
      L('M24 12 V15 M24 35 V38 M11 25 H14 M34 25 H37',paper,1.7);
      P('M14 36 L21 22 L34 14 L27 28Z',paper,1.3);P('M21 22 L34 14 L27 28Z',red,1.2);O(24,25,2.7,gold,ink,1.4);shine(11,11,5);break;
    case 'lantern':
      L('M24 1 V46',gold,3);L('M20 39 L19 45 M28 39 L29 45','#f45235',3);
      P('M14 7 H34 V36 H14Z',metal);
      P('M15 10 Q0 20 15 33 L33 33 Q47 20 33 10Z',radial(c,23,22,17,'#fff08a','#ff8335','#ea3b28'));
      L('M18 11 Q12 21 18 32 M30 11 Q36 21 30 32 M24 11 V32','#9c3931',1.55);shine(26,18,5);break;
    case 'worm':
      L('M10 38 Q2 25 16 23 L25 24 Q42 25 39 15 Q36 5 24 10 L19 13',ink,13);
      L('M10 38 Q2 25 16 23 L25 24 Q42 25 39 15 Q36 5 24 10 L19 13',red,9.5);
      L('M9 35 L14 33 M10 27 L14 29 M20 21 L19 26 M29 21 L30 26 M36 17 H41 M34 9 L32 13',paper,2.2);
      O(19,12,2.6,ink,null);break;
    case 'shrimp':
      P('M8 11 Q39 -4 42 19 Q44 38 24 39 L23 44 L11 40 L9 30 L19 32 Q40 26 21 24 L15 20 L5 22 L9 16 L2 14Z',red);
      L('M25 8 L23 22 M35 11 L29 21 M39 23 L31 23 M34 31 L29 28',paper,2);
      O(16,14,3,ink,null);break;
    case 'spark':
    case 'stars':
      P('M23 3 Q26 21 39 24 Q25 26 23 45 Q20 26 5 24 Q19 21 23 3Z',metal);
      shine(22,24,10);sparkle(c,37,10,8,white);sparkle(c,9,38,5,white);break;
    case 'sun':
      for(let j=0;j<8;j++){c.save();c.translate(24,24);c.rotate(j*PI/4);L('M0 -16 V-21',gold,3.5);c.restore();}
      O(24,24,11.4,metal,white,2);break;
    case 'moon':
      P('M30 5 A20 20 0 1 0 44 33 A18 18 0 0 1 30 5',metal,1.9,white);
      shine(33,17,9);break;
    case 'sail':
      P('M23 3 L22 32 L4 32Z',paper);P('M27 6 L43 31 H27Z',red);
      P('M4 35 H45 L37 43 H14Z',pair('#e9cd7a','#b55e33'));break;
    case 'heart':
      P('M24 42 Q-4 23 6 11 Q15 2 24 13 Q32 2 41 11 Q52 22 24 42Z',red);
      shine(14,16,6);break;
    case 'cup':
    case 'crown':
      if(name==='crown')P('M6 13 L16 22 L24 6 L33 22 L43 13 L38 38 H11Z',metal);
      else {
        L('M13 13 H5 Q5 28 19 29 M35 13 H43 Q43 28 29 29',gold,3);
        P('M10 7 H38 Q37 28 27 32 V37 L35 40 V44 H13 V40 L21 37 V32 Q11 28 10 7Z',metal);
      }
      shine(24,22,9);break;
    case 'whale':case 'fish':
      P('M4 14 L16 19 Q34 6 45 22 Q36 39 16 30 L4 36 L8 25Z',cyan);
      O(35,21,2,ink,null);L('M16 22 L20 26 L17 30',white,2);break;
    case 'shell':
      P('M21 42 Q-2 29 6 17 Q9 12 13 14 Q20 2 24 8 Q30 2 35 14 Q42 10 43 20 Q47 30 27 42Z',pair('#ffdfc9','#f58182'));
      L('M13 14 L22 38 M24 10 V37 M35 14 L27 38','#fff1cc',2.3);break;
    case 'bubble':case 'pearl':
      O(22,27,15,radial(c,17,20,20,white,'#a7ebfa','#9b92f5'),'#e9faff',1.5);
      if(name==='bubble')O(37,10,6,cyan,white,1.4);
      shine(14,18,6);break;

    default: {
      const paths={
        hook:'M34 14 V31 A13 13 0 0 1 8 31 V25 L16 31 M34 14 a5 5 0 1 1 .1 0',
        sound:'M5 17 H13 L24 8 V40 L13 31 H5Z M31 17 Q38 24 31 31 M36 10 Q50 24 36 38',
        mute:'M5 17 H13 L24 8 V40 L13 31 H5Z M32 18 L43 30 M32 30 L43 18',
        close:'M12 12 L36 36 M36 12 L12 36',
        back:'M20 10 L6 24 L20 38 M7 24 H43',
        next:'M16 8 L32 24 L16 40',
        down:'M9 17 L24 32 L39 17',
        pin:'M24 44 Q9 28 9 19 A15 15 0 1 1 39 19 Q39 28 24 44 M24 13 a6 6 0 1 0 .1 0Z',
        camera:'M4 16 H12 L16 10 H32 L36 16 H44 V39 H4Z M24 19 a8 8 0 1 0 .01 0Z',
        check:'M7 24 L19 36 L42 10',
        plus:'M9 24 H39 M24 9 V39',
        settings:'M17 5 L20 10 H28 L31 5 L39 11 L36 16 L40 22 L45 23 L43 32 L37 32 L32 37 L33 43 H15 L16 37 L11 32 L5 32 L3 23 L8 22 L12 16 L9 11Z M24 17 a7 7 0 1 0 .01 0Z',
        wind:'M5 16 H27 a6 6 0 1 0 -6 -6 M7 24 H38 a5 5 0 1 0 -5 -5 M4 32 H27 a6 6 0 1 1 -6 6',
        pause:'M16 10 V38 M32 10 V38',
        lock:'M10 21 H38 V41 H10Z M15 21 V15 A9 9 0 0 1 33 15 V21 M24 29 V33',
        puzzle:'M5 42 V26 H25 V6 H43 V24 M5 6 V16 M16 41 H41 V32',
        reel:'M25 10 a14 14 0 1 0 .1 0Z M25 17 a7 7 0 1 0 .1 0Z M25 38 L40 43 M37 40 L41 35',
        target:'M24 7 a17 17 0 1 0 .1 0Z M24 17 a7 7 0 1 0 .01 0Z M24 3 V12 M24 36 V45 M3 24 H12 M36 24 H45',
        bell:'M7 35 Q14 31 13 18 Q15 8 24 9 Q35 8 35 22 Q35 32 41 35Z M20 41 Q24 46 28 41 M24 8 V4',
        fullscreen:'M7 19 V7 H19 M29 7 H41 V19 M7 29 V41 H19 M29 41 H41 V29',
        eye:'M3 24 Q24 -4 45 24 Q24 52 3 24 M24 16 a8 8 0 1 0 .1 0',
        left:'M31 8 L15 24 L31 40',
        help:'M24 5 a19 19 0 1 0 .1 0 M17 19 Q17 12 24 12 Q31 12 31 18 Q31 22 24 26 V28 M24 35 V36',
        clock:'M24 5 a19 19 0 1 0 .01 0 M24 13 V25 L32 30',
        reset:'M7 19 A17 17 0 1 1 7 31 M7 7 V20 H20',
        save:'M24 5 V31 M14 22 L24 32 L34 22 M7 33 V42 H41 V33',
        arrow:'M7 24 H40 M25 9 L40 24 L25 39'
      };
      L(paths[name]||paths.stars||paths.help,white,name==='pause'?7:3.55);
    }
  }
  const url=canvas.toDataURL();
  iconCache.set(name,url);
  return url;
}
function icon(name,cls='') {
  return `<img class="icon ${cls}" src="${symbol(name)}" aria-hidden="true" draggable="false" alt="">`;
}
