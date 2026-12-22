// 中国传统星官：1283 颗星、289 官（已去掉明末增补的近南极诸官）。
// 星位与连线取自 d3-celestial 0.7.35（BSD-3），历元 J2000。
// 编码：每颗新星 4 位 62 进制 = (赤经/0.15° *1200 + (赤纬+90)/0.15°)*5 + 星等级；"-xx" 引用已出现的星；"." 断笔；"," 换官。
const ROWS = `BIDbB8qJB2ayAum3.BavOBIBpBBwZ-03A6nZ.-04Bij0,0ZFb0Mst,EusfEJL6E6rJDvwNDCbd.-0EDepP.-0CEc0H,bOXTcH8ad 3c
G3QcTiJ,ju4VkVUjlEkIldj4m8vqlwQR,eW3SeJXieEpYeA7Y,LUMbLXVMLy35M18q,jZhLkCj1kKUSk3If,XnNOYCRS,IOMTHoU Ps
qHHjFGxT0.-0iGKP0G4oS.-0kGhmU-0h.-0mH0Tw.-0lFkWO,Zmh5Zw5zaRLV.-0pa3pv,2PGZ20If26Zd1cvi1g481YHo26go2P vI
Oi2w9K2mkx30mn3PkS3L3K36yu30hs2l6N-0t,LmxtLxtOMBxeM7Hd.Ljrd-1C.-1BMT8EMvDiNH30,5Lt74p5V4lxA,9SJk9SJu ct
9VRY9Tsb.-1K9VRD9YYp9dF5,pF1vp7FHotCK.-1RpWAhpcPYpZIP.-1U-1W,qLkuqZo8qWiMqNM1,w7POw4Om,Tos3SaQNSiGfS LL
JKvSJNf,V3KhVxW4WZ1JWqFrXAbU,fYPNfE67eccQe8wtdiPedEiHddeTdunxetbhf4WdfqrU,hRVIi665ikh5jetXlWKtm4bmlh 9B
72kEWJjH9BiOT2hEfE,teJEtpI8skCp,gOzggS5EgYI6hJ6oiMfOinE6iakXiDLyi5Xx.-2DgTe6,6rZx744x78kD,fAaRfWQqfn 6H
aQ,NpI7Nu1iO0HcOKZf.-2SNWYONUyKO0Cc.-2S-2Y,sDIHrXFC,RhaDSjaH.-2bSgSB.-2bRH4A.-2cTaeI-2d.-2fU2ks.-2cS 4L
VYqTJWWSpsISje0Rvh4Rntl.-2kTEs3Tk5D.-2dSBCVT2HtRvYMTKz5,OpfoPddxQGctPMQJ.-2t-2w.-2tOM1M.-2vQnP5,Veb0 Im
VTjIUsG9UeAR.-31V4hs.-30VYPn.-32UZT0,ZRUKVdqKT1VZO78wHONfCMBR8P7a,cq9veNMvfJ9AhCFUld0lphuCwFji22Id,E cc
5OWE3pW.-3LEA4X,F6DNEtjvEZS6DBf4.-3QCTsX.CspoCrKzEvKx,0UIr09zkyM3e.-3W0DB0.-3W0xzL.-3W0c4r,pkTSpnbzq lK
06Lpwxkq04Z,t8lptdy7vbm8vBGq,RrdtRmufTygZUsuEWUnCXkpLYjeY,JYGFJ6CQIs9P,cfLRbPJvaQSeZe5dWIXo,voI3,kSC ga
8lMPFlxsdmBwUmGdRmF5Om7I0lmzxlgkhkjQYkjOc-41,jPDvjhwo,CIbvCRy9CNGiCNG4CCJuCAk4CDquCLd5CY6s,DyuVDmOmE Oc
SWjElGu,2Pac,WZK1W7EgVrdkVdb5VJHkUuKFUKRj,vasLv7E7uHjmsJytqt1pr5U4sRjx,cGrDapuTabr1,fRuGgNdc,67xy6VQ DJ
05kbV.66UH5yc86hs1,iHxGi8YjhrLE,u5AttpWetd0D,-33,xwFU1SKT2Yze315V5ezb7OeM8mU78pb78pZG,duTTdYc5,TQ4A, mi
Zuki,Ujif,5zBw7JtL7wt07yPC7vFW7nQX7AOs6oZ6,ZgkxZJMdZ6sR,hPqs,fbCSfQG4fIRJfeHQ,fLrGeqdSevIjfeZBfpSB,c d6
NHOcfy5,E5GeE5GKE5G3.-5Y-0D,ewgmecMNeJb4,ubcpuIso.-5eusnG.-5euSGv.-5e-29,xeKqxm8Yy4rW,3lAC4A8k52lu4t CN
OY,l7eokh8SkLIalTXklj8blsU7m3OK,1a1O,itUt,tY3CtbBO,9gm884uC5Hf95JD75Cws5QzN58Fk4Lrb3qds,6GSe4pSU3cVY Sw
310F23ea1uGT,b9IrainBaazd,vhTS2v1q6OSGiBIugF4sdci6,eZAXeajE.-6O-0S,nNRGmtmn,oBNJoJBBoSX0oEUN-6S,dcJl NF
dADAcw8zdEqxdZ8odrs2eCAUeLYleLac,KaEgL0l2LGOsKi4o,gmFFhrKki6uAgNDdgkev,oA66nzBvnmij,Yp6iYp6JZAxKZVFs LM
,iGuD,Hz0zIdZaJW82K2yQJe2MJGcG-6xHa1EHCZiIMKt-6y,gYkJgi6XgPM4gCsb,SKxq,qKPqq1gTpwzQqB2d-7A.-7CpqkQ,- Mj
6849Oh.-683DdK.-682zYp.-683cZm.-684KHS.-684sco,gwC2gxkZh2QPhL8Z,Luue,7WGS,AMjj,JV6o,eZ1ueHqU,lk0wm2j gD
umFEUmZXimkTgmkUk,lciHlQC9lnbQm9U9,enE9,WiK7,IZSn,rNU8,VzBAW8WRVmgF,BduhBzjBCIRLCb84Cb6mCC6SC4IBBlXQ To
CipA,AgVEAaHtB3yJBcJZBv03Buzt,OVdFO0OJNr0S,uJ8ntheaskLKskN1,9STf9zEXA2Jq9pnX9QpK9M9u,D6KeD9RdDQbzDQc B6
U,2wFe,G4SfGhTtHM2zHQjEHNZeGRpP-8J,hxo8,a5efZiEUZq14a447,t7PutqhP,Z4fTajjIZWrHYnbpY2jwWz6bVx6ZVnk7VF Sd
PkVOkq,WOIu,VMJTVKkEVMIlVQybVG3GVBMmVXCyVSWPUuBIVgYZVrT6VU3PUjE1UOwR,G7HZ,x9NtwsD8wDbTvaaMvMYav8Us,0 rm
5RAyNj205PX0EmM-92.-93wWCRvbzgugDRtfklsqDusZ3AsRDmsfH4-9A,vMeivUT9.vADbvDLb.wm4AwyYB.-1c-9F.-1c-9H.- 8E
1c-9I,rdAEs5Ge,q1YBpyPoptihpazF,AO6zAXSLB2fLAwR8,fDwNfbMS,RuIDRjM9RjKm,H4BKHe3lKMekIxGvCdTxDZDY,pzr6 vs
q2wxqIWv,St7zTGVeSzJw,IiagIlhdJISF,YOTFauUc,WDiXWXzs,LQ39NHYnMWlL.O0q7MOw1NKdq,PowwPUgsOSh4P2ZQ,TasZ CS
TcQRUFRoURx7,leKqmQgGmWunmxR0nmvB,lBY6,hRbfhXr7hnSl,j8UW,w4Bkwe5Jx6CwxbQ1yPNR,XXfEZWwS,XAP4YTXe,D9Pq vK
Cp4T,fw3mf85cefyxdzohd5bwcoPYcQxk,dFpIcfvjbkAHbiawc96zcj16cY40bzjNbPrQb0qz,cGt0,uFhou6L9,TunxU2ekT3m wG
9T5JxT5JXT8QXTO1E,I72wH8CB,s8riroXXskGtsp0D,dXBN,Vz9JWEjM,YBJPXVAp,MmOhN202,MeQEMpLBPtjMQ7lbSUPrSSqD B6
,i9aEfU8U.-BBg0sZ.-BBfCyD.-BBgduA,S0h4RX1wR0EtR80Q,gYIL,r3N2qu1b.r84irdHo.roDrsKyH.rFqzrHPb,EX7p,iOX ev
0iXr3.jS5Rhgmj.hwOjie9J,QbMnQWf6R6Y1RQrv,FRivFce6Fm1oFcfA,ItXYJZfoKM51Keqo,rJEurUAE,F2qbFIQsFIPCEtQs vr
,srwssXeZ,sXdMsdtB,rpzJrlJJ,HmqvH6gUGVDUG7mQ,UPUxQVXGQQru,FohlFRH2,TeLO,YUBA,Timt,S76N,uiIwuR82sqnAs 3M
eJxramysWZTtB97u2DfuO1vyOEyyDKRxt31xBLGuxvQw69SwRztwg2hxVWrxrNdxbkpxX3r,8V2C,j3g2iB24i6KBjBQyiTgQ,ko 8n
NEl5XMlAE5lJcZliaPlv4fm60Tm2tRlyDH,0oeS2sdC3XEO4h0s4Mfo52m5,9esn,mNo1nDKenrv5oUvAoQDEmi54,7AYO7lzf8b j5
TB96fo9Nq9ARObAiZWAtVqAnIb,Zlp9cO8XdkNl.epXYbgQ8bBFs,5Cgd4NFd47cl3nJp4CGq44RL4FMN4tue5SER5mVx5kxM-DD Z6
,oqB7oXRro8U2o2FK,dKcZdNjE,vjaA,CjD2CFWsCynoDPMB-DV,qBUOoyYGpbYdqG86rfXqtYd4uXVWvUpUwhli,LjRQM0cBMMV dt
8LpkiLz8UMGLuMUOt,EBjf,txn0,DR1KDlJi.-DrDdXN.-DrD9tJ.-DrDG5G,2HBS2LqP1vIM1sC1,nd7lnmSO,MzTr,fECQg29Z Tx
goXBgtEygxwGhXoriLkLjBJL,hPUehScQhjnjhuje,B8saAoZd,BBw6BUfT.-EHAulGBIAJBh8MBloXBZJHB5eB,rRDYrdkGrVy5 zM
qlATq6cYovH2njtjpId3qJ0d-EP,0iow0tjx0nUD,H0E1,RSVYSv0M.RgX4Szim.RjdtSfQs,sSsqslbPsoissqGWsqGMrswIrX4 iq
FqvcYqsVFrHUWrYgFrpqgrw5X,SOPESnLMU3OTU6Yg-Ev,8ql78qkK8hMm8b7H,XEzgXtZy,tZN3stDaslOZtkGmtoxL-F5,ZonB 9Z
ZwaoaK0j,7fJx8Rhp7Z7T6w6k5bN46EOB6Yej6rMm6hyX6PEX5yhS5Wb25ZiG,drc8,KY2fLrDMM24ONaqENyEo,ZKhRYAuy,rQi BC
SqWWy.-FYrB84qIUt.-FZ-Fb,Pc7IPuqk,YuiF,8WXG8CFM82s3.-Fg8kbM,5Dcz6S7U76fL,movUmnMxmqWW,3pbk.4ra75kDI6 6N
AmT6hbK7U0f9LXb9b9A9cikApfCB5GmBYxLBUHV,A0KW9V7m9NLC8woC8DY57PbI6uL96vrL7BRo7f588OMY8yGR9Waa9Y939pJA rY
A4vE,j7eQiowQicSdiRX8iIAPi7Dwi8lVinKk,qA4Ar7LFoLdCmEWAjL2z,IcU3IUeYHjqT,kJPsja9g,076915xr,uJ05udGX,1 7I
qZF,LG7hLzMSMDRRM8lv,57f34loT4GcG3mxt36pn2ek023HG,0Ohn1PAt25Gx1jPS1Lyl,OoknOrpcO3rbN3QZNMBA,CThTDJJv cu
F68LF7cwDi8y,7pL75Hfn.-H574X1.-H58Qmo.-H5AWMg,TlrKTlsG.-HATavn.-HAU32S.-HATqWU,HKxJI7JNIikaJ9HGJsXe, Zi
X1GnWgwiWBipUu6N,eT0ReDNBe2QNdbts,maAZn6vwnO5enc8n,DVlvDtAUDPVr,VEiC,UDzt,u7vEuP64uz0Cvmwe,MhUUMx4ON el
SGyNYUlOSfwOVlsNhn4O0UaOaOmOt9IPtYsQ1KnPUWwPXbsOPLx.-HsQZaD.-HsPW26,ZwXy,-0o,b0wBb5dx,GeLr,V4va,QdGS qL
QeqH,3diG3qAL45kP4RZc4ARr,nHTUnTwemu1bmx7enNdunM4anQjhnNaro6qV,Z27FYjNQYo2q,j4RY,tUnftlxNtzyy.uIhwuN Sl
MZtzvL.uQSzv6bnvYgN.vJ6yur3SvNqH.vEU2uuCmuVEi.uecZuQaAuCXH.ujKpv24bvD01.vR2kvdWNvU8a.vPS2vgbdvgbQ.wJ yh
a6wL8AwBkr.xISTxFKgwzjF.wrvhwrySwicc.wieiwfXOwZII.wDSHwAKZw8lx.wcQaxZgXxhUE,CyYTCeHECvSqDKQH,mVeylHC b5
BiBCJ.-J8kDcC,AHoA,-08,x32ax9GTxyn9xg4F,udgytrIstssKsj4Nsnlu,QY42R7xvRFjmQeFG,EFwJDu4l,ab3t,Xnx0,ZmX tv
uaunxb4AbbXpYbwnV,bMsLbs5lcWek,-35,lCCaktSplDkI,-34,XFNNWkBRX2t2,EqNIEGSbDpv2CxHSCVBMBqae,CgHOChojCs ZM
kD-Jo.EkDRElnAEfY5-Jr.DzLTEDNT,aCyWa6kE.ZKI7ZCUe.a3YKaMI7.YyYdYtrjYeFz.XafR,kDbT,EpqJEja8,lF9slIG8,j dD
KOLjLwNjP32jYQK,icgiip9x,6gbO6pwz6uao7DK17768,nXAxnYjUnpuZnubEoJZloMgHoGQmoW27oy7Z,b9DVayHkazp9,H72L fj
HXXZGw4fH5QpGmgtHGLHGl6kGjXjHKzz 0y`;

const NAMES = '毕宿 壁宿 参宿 氐宿 斗宿 房宿 鬼宿 箕宿 角宿 井宿 亢宿 奎宿 柳宿 娄宿 昴宿 牛宿 女宿 室宿 太微右垣 太微左垣 天市右垣 天市左垣 危宿 尾宿 胃宿 心宿 星宿 虚宿 翼宿 张宿 轸宿 紫微右垣 紫微左垣 觜宿 八谷 八魁 败瓜 败臼 北斗 北河 北极'.split(' ');

// 二十八宿距星（J2000 赤经、赤纬，度）
export const MANSIONS = [
  ['角',201.298,-11.161],['亢',213.224,-10.274],['氐',222.720,-16.042],['房',239.713,-26.114],['心',245.297,-25.593],['尾',252.968,-38.047],['箕',271.452,-30.424],
  ['斗',281.414,-26.991],['牛',305.253,-14.781],['女',311.919,-9.496],['虚',322.890,-5.571],['危',331.446,-0.320],['室',346.190,15.205],['壁',3.309,15.184],
  ['奎',11.835,24.267],['娄',28.660,20.808],['胃',40.863,27.707],['昴',56.219,24.113],['毕',67.154,19.180],['觜',83.705,9.490],['参',83.002,-0.299],
  ['井',95.740,22.514],['鬼',127.899,18.094],['柳',129.414,5.704],['星',141.897,-8.659],['张',147.870,-14.847],['翼',164.944,-18.299],['轸',183.952,-17.542],
];

const A = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
export const checkRows = () => ROWS.split('\n').map((r, i) => {
  const s = r.slice(0, -3); let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 3844;
  return A[Math.floor(h / 62)] + A[h % 62] === r.slice(-2) ? -1 : i;
}).filter(i => i >= 0);

export function decodeStars() {
  const src = ROWS.split('\n').map(r => r.slice(0, -3)).join('');
  const val = s => { let n = 0; for (const c of s) n = n * 62 + A.indexOf(c); return n; };
  const stars = [], segs = [];           // stars: [赤经°, 赤纬°, 星等级 0..4]; segs: [i, j, 官序]
  src.split(',').forEach((g, gi) => g.split('.').forEach(line => {
    let prev = -1;
    for (let i = 0; i < line.length;) {
      let id;
      if (line[i] === '-') { id = val(line.slice(i + 1, i + 3)); i += 3; }
      else {
        const n = val(line.slice(i, i + 4)); i += 4;
        const q = n % 5, m = (n - q) / 5, de = m % 1200;
        id = stars.push([(m - de) / 1200 * .15, de * .15 - 90, q]) - 1;
      }
      if (prev >= 0) segs.push([prev, id, gi]);
      prev = id;
    }
  }));
  return { stars, segs, names: NAMES };
}
