'use strict';

/**
 * Generates the illustrated artwork used across the site. Keeping it as SVG
 * means the whole site stays fast and works without a photo library.
 */
const fs = require('node:fs');
const path = require('node:path');

const OUT = path.join(__dirname, '..', 'public', 'assets', 'art');
fs.mkdirSync(OUT, { recursive: true });

const grain = (id) => `<filter id="${id}"><feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" stitchTiles="stitch"/><feColorMatrix type="saturate" values="0"/><feComponentTransfer><feFuncA type="linear" slope="0.055"/></feComponentTransfer></filter>`;

const hero = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#041a23"/><stop offset="0.42" stop-color="#0b4657"/><stop offset="0.72" stop-color="#2e7f92"/><stop offset="1" stop-color="#e0a06d"/>
  </linearGradient>
  <linearGradient id="river" x1="0" y1="0" x2="0.4" y2="1">
    <stop offset="0" stop-color="#e9b47c"/><stop offset="0.35" stop-color="#2e93ad"/><stop offset="1" stop-color="#062c3a"/>
  </linearGradient>
  <radialGradient id="sun" cx="0.5" cy="0.5" r="0.5">
    <stop offset="0" stop-color="#ffe4b0" stop-opacity="0.95"/><stop offset="0.45" stop-color="#ffcf8f" stop-opacity="0.45"/><stop offset="1" stop-color="#ffcf8f" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="haze" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#f2c48c" stop-opacity="0"/><stop offset="0.6" stop-color="#f2c48c" stop-opacity="0.25"/><stop offset="1" stop-color="#f2c48c" stop-opacity="0"/>
  </linearGradient>
  ${grain('grain-hero')}
</defs>
<rect width="1600" height="1000" fill="url(#sky)"/>
<circle cx="1110" cy="520" r="330" fill="url(#sun)"/>
<circle cx="1110" cy="520" r="86" fill="#ffd9a1" opacity="0.9"/>
<g fill="#f4c795" opacity="0.35">
  <ellipse cx="700" cy="300" rx="220" ry="9"/><ellipse cx="780" cy="322" rx="150" ry="7"/><ellipse cx="1240" cy="250" rx="180" ry="8"/><ellipse cx="1180" cy="278" rx="110" ry="5"/>
</g>
<path d="M0 590 L120 545 L220 575 L330 520 L420 560 L520 500 L610 555 L700 515 L790 560 L900 525 L1010 575 L1120 535 L1220 580 L1330 540 L1440 585 L1600 545 L1600 1000 L0 1000 Z" fill="#0e3c48" opacity="0.85"/>
<path d="M0 650 L120 600 L230 640 L330 590 L440 640 L560 585 L660 640 L790 595 L910 650 L1040 600 L1160 650 L1280 605 L1400 650 L1510 610 L1600 645 L1600 1000 L0 1000 Z" fill="#0a2f3a"/>
<path d="M0 720 L140 690 L260 720 L380 680 L500 725 L640 690 L780 730 L920 690 L1060 735 L1200 695 L1340 735 L1470 700 L1600 730 L1600 1000 L0 1000 Z" fill="#07232d"/>
<path d="M720 640 C 860 680 930 760 980 830 C 1030 900 1100 960 1180 1000 L 900 1000 C 860 930 800 860 700 810 C 620 770 560 720 500 700 Z" fill="url(#river)" opacity="0.95"/>
<path d="M745 660 C 870 705 930 785 975 850 C 1010 900 1060 955 1120 1000" stroke="#ffd7a6" stroke-width="3" fill="none" opacity="0.35"/>
<path d="M790 760 C 840 800 870 850 900 900" stroke="#bde8ef" stroke-width="2" fill="none" opacity="0.25"/>
<g fill="#04161d" opacity="0.9">
  <path d="M0 1000 L0 870 C 90 850 150 880 210 870 C 260 862 300 840 340 855 C 300 890 260 930 240 1000 Z"/>
  <path d="M1600 1000 L1600 860 C 1510 845 1460 880 1400 870 C 1350 862 1300 835 1260 850 C 1310 895 1350 940 1370 1000 Z"/>
</g>
<g stroke="#03141a" stroke-width="4" fill="none" opacity="0.85">
  <path d="M120 930 L120 840"/><path d="M120 880 L100 860 M120 895 L142 872 M120 910 L96 892"/>
  <path d="M1470 940 L1470 850"/><path d="M1470 890 L1448 868 M1470 905 L1494 882"/>
</g>
<g transform="translate(1220 300) rotate(-8)" fill="#f7f1e7" opacity="0.9">
  <path d="M0 0 L46 8 L18 14 L12 26 L4 14 L-10 12 Z"/>
</g>
<path d="M1000 360 C 1080 330 1140 320 1195 305" stroke="#f7f1e7" stroke-width="2" stroke-dasharray="3 9" fill="none" opacity="0.5"/>
<g fill="#f7f1e7" opacity="0.55">
  <path d="M980 380 q6 -6 12 0 q6 -6 12 0" fill="none" stroke="#f7f1e7" stroke-width="2"/>
  <path d="M930 405 q5 -5 10 0 q5 -5 10 0" fill="none" stroke="#f7f1e7" stroke-width="2"/>
</g>
<rect y="560" width="1600" height="200" fill="url(#haze)"/>
<rect width="1600" height="1000" filter="url(#grain-hero)" opacity="0.5"/>
</svg>`;

const dubai = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="dsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241a3c"/><stop offset="0.45" stop-color="#7c3f62"/><stop offset="0.72" stop-color="#d47a5c"/><stop offset="1" stop-color="#f2c185"/></linearGradient>
  <linearGradient id="dwater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98a63"/><stop offset="0.4" stop-color="#5a4364"/><stop offset="1" stop-color="#1a1a32"/></linearGradient>
  ${grain('g-dubai')}
</defs>
<rect width="800" height="1000" fill="url(#dsky)"/>
<circle cx="580" cy="560" r="74" fill="#ffd8a3" opacity="0.95"/>
<circle cx="580" cy="560" r="160" fill="#ffd8a3" opacity="0.12"/>
<g fill="#2a2038" opacity="0.9">
  <rect x="40" y="470" width="42" height="220"/><rect x="94" y="430" width="26" height="260"/><rect x="132" y="500" width="54" height="190"/>
  <rect x="198" y="450" width="22" height="240"/><rect x="232" y="520" width="48" height="170"/><rect x="300" y="410" width="30" height="280"/>
  <rect x="352" y="480" width="58" height="210"/><rect x="424" y="440" width="24" height="250"/><rect x="462" y="520" width="46" height="170"/>
  <path d="M560 690 L560 330 L572 330 L572 240 L578 240 L578 170 L584 170 L584 240 L590 240 L590 330 L602 330 L602 690 Z"/>
  <rect x="620" y="470" width="40" height="220"/><rect x="672" y="510" width="52" height="180"/><rect x="736" y="460" width="36" height="230"/>
</g>
<g fill="#ffd9a3" opacity="0.6">
  <rect x="560" y="360" width="42" height="4"/><rect x="562" y="390" width="38" height="4"/><rect x="562" y="420" width="38" height="4"/><rect x="562" y="450" width="38" height="4"/>
  <rect x="352" y="500" width="58" height="3"/><rect x="352" y="530" width="58" height="3"/><rect x="352" y="560" width="58" height="3"/>
</g>
<rect y="690" width="800" height="310" fill="url(#dwater)"/>
<g fill="#ffd9a3" opacity="0.18">
  <rect x="560" y="700" width="42" height="120"/><rect x="352" y="700" width="58" height="90"/>
</g>
<path d="M0 780 C 120 730 220 790 340 760 C 470 728 560 790 680 760 C 740 745 780 755 800 750 L800 1000 L0 1000 Z" fill="#2a1e33" opacity="0.55"/>
<path d="M0 1000 L0 880 C 160 850 260 900 410 880 C 560 860 660 905 800 880 L800 1000 Z" fill="#160f22"/>
<rect width="800" height="1000" filter="url(#g-dubai)" opacity="0.6"/>
</svg>`;

const bali = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="bsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2b33"/><stop offset="0.48" stop-color="#2f7f78"/><stop offset="0.78" stop-color="#a9c9a0"/><stop offset="1" stop-color="#f2d6a2"/></linearGradient>
  <linearGradient id="bterrace" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4f8f5a"/><stop offset="1" stop-color="#1d4b36"/></linearGradient>
  <radialGradient id="bsun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe6b4" stop-opacity="0.9"/><stop offset="1" stop-color="#ffe6b4" stop-opacity="0"/></radialGradient>
  ${grain('g-bali')}
</defs>
<rect width="800" height="1000" fill="url(#bsky)"/>
<circle cx="590" cy="310" r="170" fill="url(#bsun)"/>
<circle cx="590" cy="310" r="66" fill="#ffdfa7" opacity="0.95"/>
<path d="M0 470 L110 400 L190 455 L290 370 L400 470 L500 410 L610 480 L720 420 L800 465 L800 520 L0 520 Z" fill="#2c5b4a" opacity="0.8"/>
<g fill="none" stroke="#d8e8c8" stroke-width="1.4" opacity="0.22">
  <path d="M0 520 C 180 500 320 540 460 520 C 600 500 700 530 800 515"/>
  <path d="M0 560 C 200 540 340 580 480 558 C 620 536 720 566 800 550"/>
</g>
<path d="M0 545 C 120 525 220 560 340 545 C 480 527 600 562 800 540 L800 610 L0 610 Z" fill="#3c7a4c"/>
<path d="M0 610 C 140 585 260 625 400 605 C 540 585 660 620 800 600 L800 680 L0 680 Z" fill="#356f45"/>
<path d="M0 680 C 150 655 290 700 430 675 C 570 650 690 690 800 670 L800 760 L0 760 Z" fill="#2c6240"/>
<path d="M0 760 C 160 735 300 780 450 755 C 600 730 700 765 800 748 L800 860 L0 860 Z" fill="#23523a"/>
<g fill="none" stroke="#b9d6a6" stroke-width="1.6" opacity="0.28">
  <path d="M0 585 C 150 565 280 600 420 580 C 560 560 680 592 800 575"/>
  <path d="M0 650 C 150 625 300 665 450 642 C 600 620 700 650 800 635"/>
  <path d="M0 725 C 160 700 300 742 460 718 C 610 695 710 725 800 710"/>
  <path d="M0 805 C 170 782 320 820 480 798 C 620 778 720 805 800 792"/>
</g>
<g fill="#0b2b26" opacity="0.85">
  <path d="M60 860 L60 700" stroke="#0b2b26" stroke-width="9"/>
  <path d="M60 706 C 18 696 -8 716 -22 742 C 10 724 38 722 60 730 Z"/>
  <path d="M60 706 C 102 696 128 716 142 742 C 110 724 82 722 60 730 Z"/>
  <path d="M60 706 C 50 666 26 646 0 636 C 24 660 44 684 54 708 Z"/>
  <path d="M60 706 C 70 666 94 646 120 636 C 96 660 76 684 66 708 Z"/>
</g>
<g fill="#f2ead6" opacity="0.9">
</g>
<path d="M0 1000 L0 880 C 150 855 300 895 450 875 C 600 855 710 885 800 870 L800 1000 Z" fill="#0c2b26"/>
<rect width="800" height="1000" filter="url(#g-bali)" opacity="0.55"/>
</svg>`;

const kerala = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="ksky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#113a35"/><stop offset="0.55" stop-color="#4f8f72"/><stop offset="1" stop-color="#f0d3a0"/></linearGradient>
  <linearGradient id="kwater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d8b57d"/><stop offset="0.35" stop-color="#3d7d6a"/><stop offset="1" stop-color="#0a2f2a"/></linearGradient>
  ${grain('g-kerala')}
</defs>
<rect width="800" height="1000" fill="url(#ksky)"/>
<circle cx="610" cy="430" r="70" fill="#ffe0a8" opacity="0.9"/>
<path d="M0 560 C 90 500 180 540 270 500 C 360 460 450 520 540 490 C 640 456 720 500 800 470 L800 1000 L0 1000 Z" fill="#1f5343" opacity="0.8"/>
<path d="M0 620 C 120 580 220 640 340 610 C 470 578 600 630 800 590 L800 1000 L0 1000 Z" fill="#123f35"/>
<rect y="620" width="800" height="380" fill="url(#kwater)"/>
<g fill="#f3e5c6" opacity="0.92">
  <path d="M180 740 L560 740 L590 790 L150 790 Z"/>
  <path d="M240 740 L240 660 L500 660 L500 740 Z"/>
  <path d="M260 660 L300 620 L460 620 L500 660 Z"/>
  <rect x="300" y="690" width="40" height="30" fill="#123f35"/><rect x="380" y="690" width="40" height="30" fill="#123f35"/>
</g>
<g fill="#0a2a24">
  <path d="M60 800 C 90 740 120 700 144 680 L154 684 C 132 724 112 770 102 810 Z"/>
  <path d="M124 680 C 84 670 56 680 36 700 C 70 688 100 690 124 698 Z"/>
  <path d="M124 680 C 164 670 192 680 212 700 C 178 688 148 690 124 698 Z"/>
  <path d="M124 680 C 114 640 94 620 70 610 C 92 630 108 654 116 680 Z"/>
  <path d="M124 680 C 134 640 154 620 178 610 C 156 630 140 654 132 680 Z"/>
</g>
<g stroke="#f0d3a0" stroke-width="2" opacity="0.25"><path d="M150 860 L650 860"/><path d="M220 900 L580 900"/><path d="M280 940 L520 940"/></g>
<path d="M0 1000 L0 910 C 160 890 300 930 440 910 C 580 890 700 920 800 900 L800 1000 Z" fill="#071f1b"/>
<rect width="800" height="1000" filter="url(#g-kerala)" opacity="0.55"/>
</svg>`;

const goa = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="gsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0a2f45"/><stop offset="0.45" stop-color="#2b7c95"/><stop offset="0.72" stop-color="#e8a76d"/><stop offset="1" stop-color="#f6d3a1"/></linearGradient>
  <linearGradient id="gsea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e9b47c"/><stop offset="0.25" stop-color="#2f8fa3"/><stop offset="1" stop-color="#083344"/></linearGradient>
  ${grain('g-goa')}
</defs>
<rect width="800" height="1000" fill="url(#gsky)"/>
<circle cx="580" cy="520" r="86" fill="#ffd9a0" opacity="0.9"/>
<rect y="610" width="800" height="390" fill="url(#gsea)"/>
<g stroke="#ffe1b4" stroke-width="2" opacity="0.35">
  <path d="M120 700 Q 240 680 360 700 T 640 700"/><path d="M80 760 Q 220 735 360 760 T 690 760"/><path d="M160 830 Q 300 805 440 830 T 740 830"/>
</g>
<path d="M0 1000 L0 820 C 180 780 300 840 460 820 C 620 800 720 840 800 820 L800 1000 Z" fill="#e2c08b" opacity="0.55"/>
<path d="M0 1000 L0 900 C 200 870 340 920 500 900 C 650 882 740 910 800 900 L800 1000 Z" fill="#082b38"/>
<g>
  <path d="M90 900 L90 700" stroke="#06222c" stroke-width="10"/>
  <g fill="#06222c">
    <path d="M90 700 C 40 690 10 710 -8 740 C 26 718 58 714 90 722 Z"/>
    <path d="M90 700 C 140 688 172 708 192 738 C 156 716 122 712 90 722 Z"/>
    <path d="M90 700 C 78 658 52 636 24 626 C 50 650 70 674 80 702 Z"/>
    <path d="M90 700 C 102 658 128 636 156 626 C 130 650 110 674 100 702 Z"/>
  </g>
  <path d="M150 900 L330 870 L360 890 L180 920 Z" fill="#c0563d"/>
  <path d="M210 875 L210 800 L250 800 L250 870 Z" fill="#e9d8b8"/>
  <path d="M180 800 L280 800 L250 770 L210 770 Z" fill="#c0563d"/>
</g>
<g fill="#08242e" opacity="0.8">
  <path d="M640 900 C 670 840 700 800 724 780 L734 784 C 712 824 692 870 682 910 Z"/>
  <path d="M704 780 C 664 770 636 780 616 800 C 650 788 680 790 704 798 Z"/>
  <path d="M704 780 C 744 770 772 780 792 800 C 758 788 728 790 704 798 Z"/>
</g>
<rect width="800" height="1000" filter="url(#g-goa)" opacity="0.55"/>
</svg>`;

const maldives = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="msky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#062a3c"/><stop offset="0.45" stop-color="#1d7f9d"/><stop offset="0.75" stop-color="#8ed6d6"/><stop offset="1" stop-color="#f4e6c9"/></linearGradient>
  <linearGradient id="msea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fe0d9"/><stop offset="0.35" stop-color="#2ba7b5"/><stop offset="1" stop-color="#053b4c"/></linearGradient>
  ${grain('g-maldives')}
</defs>
<rect width="800" height="1000" fill="url(#msky)"/>
<circle cx="180" cy="420" r="64" fill="#ffe8b8" opacity="0.9"/>
<path d="M0 600 C 100 580 180 600 280 588 C 400 574 520 600 640 586 C 720 577 780 590 800 585 L800 640 L0 640 Z" fill="#e9f4e6" opacity="0.55"/>
<rect y="610" width="800" height="390" fill="url(#msea)"/>
<g stroke="#d9f4ef" stroke-width="2" opacity="0.3">
  <path d="M60 700 Q 220 680 380 700 T 740 700"/><path d="M120 780 Q 280 758 440 780 T 780 780"/><path d="M40 860 Q 220 840 400 860 T 760 860"/>
</g>
<g fill="#f8f1df">
  <path d="M120 780 L120 690 L260 690 L260 780 Z"/><path d="M112 690 L190 640 L268 690 Z"/>
  <path d="M330 760 L330 680 L450 680 L450 760 Z"/><path d="M322 680 L390 638 L458 680 Z"/>
  <path d="M530 790 L530 700 L670 700 L670 790 Z"/><path d="M522 700 L600 650 L678 700 Z"/>
</g>
<g fill="#0b3b44">
  <rect x="140" y="710" width="24" height="60"/><rect x="200" y="710" width="24" height="60"/>
  <rect x="350" y="700" width="22" height="62"/><rect x="404" y="700" width="22" height="62"/>
  <rect x="550" y="718" width="24" height="60"/><rect x="620" y="718" width="24" height="60"/>
  <rect x="100" y="780" width="200" height="10"/><rect x="310" y="760" width="160" height="10"/><rect x="520" y="790" width="180" height="10"/>
</g>
<g fill="#0a2e35" opacity="0.8">
  <path d="M680 940 C 700 880 716 840 730 820 L738 824 C 724 860 712 900 706 940 Z"/>
  <path d="M730 820 C 700 812 678 820 662 836 C 690 826 714 828 730 834 Z"/>
  <path d="M730 820 C 760 812 782 820 798 836 C 770 826 746 828 730 834 Z"/>
</g>
<rect width="800" height="1000" filter="url(#g-maldives)" opacity="0.55"/>
</svg>`;

const kashmir = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="ksky2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b2239"/><stop offset="0.5" stop-color="#41678c"/><stop offset="0.8" stop-color="#c9d6dd"/><stop offset="1" stop-color="#f2e3cc"/></linearGradient>
  <linearGradient id="kwater2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c9d6dd"/><stop offset="0.4" stop-color="#3f667f"/><stop offset="1" stop-color="#0b2239"/></linearGradient>
  ${grain('g-kashmir')}
</defs>
<rect width="800" height="1000" fill="url(#ksky2)"/>
<circle cx="620" cy="420" r="64" fill="#fff6e2" opacity="0.85"/>
<path d="M0 560 L90 380 L180 540 L280 330 L390 560 L480 400 L580 570 L690 390 L800 550 L800 1000 L0 1000 Z" fill="#5d7f99"/>
<path d="M90 380 L120 440 L150 410 L180 540 L120 540 Z" fill="#e9eef1" opacity="0.9"/>
<path d="M280 330 L330 430 L370 400 L390 560 L300 560 Z" fill="#eef2f4" opacity="0.9"/>
<path d="M690 390 L720 450 L750 430 L800 550 L680 550 Z" fill="#e9eef1" opacity="0.85"/>
<path d="M0 700 C 120 660 240 710 380 680 C 530 648 650 700 800 670 L800 1000 L0 1000 Z" fill="#17364a"/>
<rect y="700" width="800" height="300" fill="url(#kwater2)" opacity="0.75"/>
<g fill="#0a1f2d">
  <path d="M240 840 L520 840 L560 880 L200 880 Z"/>
  <path d="M300 840 L300 790 L470 790 L470 840 Z"/>
  <path d="M320 790 L360 760 L420 760 L460 790 Z"/>
  <rect x="380" y="800" width="24" height="30" fill="#c9d6dd"/>
</g>
<g fill="#0a1f2d">
  <path d="M120 900 L120 800" stroke="#0a1f2d" stroke-width="6"/>
  <path d="M120 810 C 90 800 70 810 58 828 C 80 818 102 820 120 826 Z"/>
  <path d="M120 810 C 150 800 170 810 182 828 C 160 818 138 820 120 826 Z"/>
</g>
<rect width="800" height="1000" filter="url(#g-kashmir)" opacity="0.55"/>
</svg>`;

const thailand = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="tsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1520"/><stop offset="0.45" stop-color="#8f3d3c"/><stop offset="0.72" stop-color="#d98a54"/><stop offset="1" stop-color="#f4d3a0"/></linearGradient>
  <linearGradient id="twater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d98a54"/><stop offset="0.4" stop-color="#6b3a3a"/><stop offset="1" stop-color="#1c1622"/></linearGradient>
  ${grain('g-thailand')}
</defs>
<rect width="800" height="1000" fill="url(#tsky)"/>
<circle cx="200" cy="480" r="80" fill="#ffdca4" opacity="0.9"/>
<rect y="640" width="800" height="360" fill="url(#twater)"/>
<g fill="#1c1119">
  <path d="M520 640 L520 360 L540 360 L540 300 L548 340 L556 300 L556 360 L576 360 L576 640 Z"/>
  <path d="M430 640 L430 430 L446 430 L446 390 L460 420 L474 390 L474 430 L490 430 L490 640 Z"/>
  <path d="M600 640 L600 440 L612 440 L612 410 L624 435 L636 410 L636 440 L648 440 L648 640 Z"/>
  <path d="M390 640 L390 500 L430 500 L430 640 Z"/>
</g>
<g fill="#ffd9a0" opacity="0.7">
  <path d="M520 380 L576 380 M520 400 L576 400 M430 450 L490 450 M600 460 L648 460" stroke="#ffd9a0" stroke-width="3"/>
</g>
<g>
  <path d="M150 820 L400 820 L430 855 L120 855 Z" fill="#1a1119"/>
  <path d="M200 820 L200 790 L340 790 L340 820 Z" fill="#e3c79b"/>
  <path d="M200 790 L270 760 L340 790 Z" fill="#b3402f"/>
  <path d="M260 855 L260 900" stroke="#1a1119" stroke-width="5"/>
</g>
<path d="M0 1000 L0 900 C 180 870 340 915 520 895 C 660 880 740 905 800 895 L800 1000 Z" fill="#0e0a11" opacity="0.85"/>
<rect width="800" height="1000" filter="url(#g-thailand)" opacity="0.55"/>
</svg>`;

const singapore = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 1000" preserveAspectRatio="xMidYMid slice">
<defs>
  <linearGradient id="ssky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#071f38"/><stop offset="0.5" stop-color="#164f78"/><stop offset="0.8" stop-color="#6fa9c4"/><stop offset="1" stop-color="#f0d9b5"/></linearGradient>
  <linearGradient id="swater" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6fa9c4"/><stop offset="0.4" stop-color="#1f4d6e"/><stop offset="1" stop-color="#061a2a"/></linearGradient>
  ${grain('g-singapore')}
</defs>
<rect width="800" height="1000" fill="url(#ssky)"/>
<circle cx="160" cy="430" r="58" fill="#fff1d0" opacity="0.85"/>
<g fill="#0a2238">
  <rect x="60" y="520" width="44" height="180"/><rect x="112" y="480" width="28" height="220"/><rect x="150" y="540" width="50" height="160"/>
  <rect x="210" y="470" width="26" height="230"/><rect x="248" y="530" width="46" height="170"/>
  <path d="M330 700 L330 430 L342 430 L342 380 L354 380 L354 430 L366 430 L366 700 Z"/>
  <path d="M390 700 L390 480 L440 480 L440 430 L470 430 L470 480 L500 480 L500 700 Z"/>
  <rect x="520" y="520" width="36" height="180"/><rect x="566" y="490" width="26" height="210"/><rect x="602" y="540" width="48" height="160"/><rect x="660" y="500" width="30" height="200"/><rect x="700" y="550" width="52" height="150"/>
</g>
<g fill="#f2c46a" opacity="0.65">
  <rect x="392" y="500" width="40" height="4"/><rect x="392" y="520" width="40" height="4"/><rect x="392" y="540" width="40" height="4"/>
  <rect x="60" y="550" width="44" height="3"/><rect x="60" y="580" width="44" height="3"/>
</g>
<circle cx="600" cy="400" r="86" fill="none" stroke="#c7dce6" stroke-width="3" opacity="0.7"/>
<circle cx="600" cy="400" r="4" fill="#c7dce6"/>
<g stroke="#c7dce6" stroke-width="2" opacity="0.55">
  <path d="M600 314 L600 486 M514 400 L686 400 M540 340 L660 460 M660 340 L540 460"/>
</g>
<rect y="700" width="800" height="300" fill="url(#swater)"/>
<g fill="#f2c46a" opacity="0.18"><rect x="330" y="710" width="36" height="100"/><rect x="390" y="710" width="110" height="80"/><rect x="600" y="720" width="48" height="70"/></g>
<g stroke="#9fc9da" stroke-width="2" opacity="0.3"><path d="M100 780 Q 260 760 420 780 T 760 780"/><path d="M60 850 Q 240 830 420 850 T 780 850"/></g>
<g fill="#e8f2f2">
  <path d="M640 760 L640 700 L720 700 L720 760 Z"/><path d="M630 700 L680 660 L730 700 Z"/>
</g>
<path d="M0 1000 L0 900 C 180 875 340 915 520 895 C 660 880 740 905 800 895 L800 1000 Z" fill="#041420"/>
<rect width="800" height="1000" filter="url(#g-singapore)" opacity="0.55"/>
</svg>`;

const files = {
  'hero.svg': hero,
  'dxb.svg': dubai,
  'dps.svg': bali,
  'cok.svg': kerala,
  'goi.svg': goa,
  'mle.svg': maldives,
  'sxr.svg': kashmir,
  'bkk.svg': thailand,
  'sin.svg': singapore,
};

for (const [name, content] of Object.entries(files)) {
  fs.writeFileSync(path.join(OUT, name), content);
  console.log('wrote', name, `${(Buffer.byteLength(content) / 1024).toFixed(1)} kB`);
}
