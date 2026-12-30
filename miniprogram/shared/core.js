// Single source for the web bundle, server and WeChat runtime.
const S=1440
const maps = [
 ['源工重镇','Bind','2c9d57ec-4431-9c5e-2939-8f9ef6dd5cba'],
 ['隐世修所','Haven','2bee0dc9-4ffe-519b-1cbd-7fbe763a6047'],
 ['霓虹町','Split','d960549e-485c-e861-8d71-aa9d1aed12a2'],
 ['亚海悬城','Ascent','7eaecc1b-4337-bbf6-6ab9-04b8f06b3319'],
 ['森寒冬港','Icebox','e2ad5c54-4114-a870-9641-8ea21279579a'],
 ['微风岛屿','Breeze','2fb9a4fd-47b8-4e7d-a969-74b4046ebd53'],
 ['裂变峡谷','Fracture','b529448b-4d60-346e-e89e-00a4c527a405'],
 ['深海明珠','Pearl','fd267378-4d1d-484f-ff52-77821ed10dc2'],
 ['莲华古城','Lotus','2fe4ed3a-450a-948b-6d6b-e89a78e680a9'],
 ['日落之城','Sunset','92584fbe-486a-b1b2-9faa-39b0f486b498'],
 ['幽邃地窟','Abyss','224b0a95-48b9-f703-1bd8-67aca101a61f'],
 ['晶蚀之地','Corrode','1c18ab1f-420d-0d8b-71d0-77ad3c439115'],
 ['顶峰亭阁','Summit','756da597-416b-c0f2-f47b-afbdf28670bc']
]
// Map points use the original 1440 × 1440 radar coordinates.
const geography = {
  Ascent: {"turn":1,"ppm":10.08,"points":[["A树屋",573,424,false],["A大厅",868,373,false],["A大",697,289,false],["A窗",347,420,false],["A",504,205,true],["攻方",1177,819,true],["B大厅",1032,976,false],["B大",583,1025,false],["BBoat House",389,1278,false],["中路下",572,712,false],["B",411,1062,true],["中路Catwalk",756,592,false],["中路凹槽",655,484,false],["守方",190,624,true],["A花园",411,445,false],["中路市场",430,716,false],["中路庭院",710,702,false],["中路连接",741,889,false],["中路Pizza",440,644,false],["A高台",344,208,false],["中路上",957,548,false],["AWine",699,84,false]]},
  Split: {"turn":1,"ppm":11.23,"points":[["A后点",330,180,false],["A大厅",937,239,false],["A大",708,299,false],["A高台",510,394,false],["A斜坡",679,518,false],["AScreens",217,370,false],["ASewer",947,458,false],["A",453,264,true],["A高台",455,484,false],["攻方",1219,791,true],["BAlley",307,1135,false],["B后点",380,1354,false],["B连接",947,1008,false],["B车库",781,1251,false],["B高台",531,1076,false],["B",509,1248,true],["B楼梯",453,885,false],["B高台",619,986,false],["B大厅",990,1147,false],["守方",206,764,true],["中路下",887,789,false],["中路Mail",673,875,false],["中路上",696,777,false],["中路通风",613,650,false]]},
  Fracture: {"turn":0,"ppm":11.23,"points":[["Attacker Side桥",717,181,false],["BBench",477,376,false],["BArcade",333,521,false],["B高台",173,636,false],["B",135,746,true],["BGenerator",422,725,false],["B连接",494,631,false],["BCanteen",450,866,false],["A连接",948,701,false],["守方",726,636,true],["B大",202,994,false],["B树屋",340,1107,false],["B隧道",346,833,false],["A走廊",1033,1096,false],["A门",1020,1012,false],["A绳索",920,919,false],["A大",1190,1004,false],["A",1181,752,true],["A落差",1119,619,false],["ADish",958,396,false],["AGate",978,209,false],["攻方",695,1176,true]]},
  Bind: {"turn":0,"ppm":8.5,"points":[["A出口",1330,752,false],["A连接",745,852,false],["A大厅",1099,874,false],["A小",899,715,false],["A",1057,480,true],["A传送",872,592,false],["攻方",837,1380,true],["B出口",681,635,false],["B走廊",411,290,false],["B连接",608,853,false],["BFountain",373,906,false],["B长廊",277,742,false],["B小",571,763,false],["B",420,450,true],["B传送",217,626,false],["B窗",465,643,false],["A浴室",1209,620,false],["Attacker Side洞穴",853,1060,false],["A凹槽",846,662,false],["守方",744,149,true],["B肘区",228,441,false],["B花园",355,616,false],["A灯房",838,489,false],["A高台",1048,300,false]]},
  Breeze: {"turn":0,"ppm":10.08,"points":[["中路走廊",921,771,false],["A桥",1025,353,false],["守方",1025,303,true],["Defender SideArches",539,252,false],["中路Wood Doors",927,713,false],["中路Pillar",718,779,false],["中路上",723,577,false],["中路Nest",697,328,false],["B窗",249,975,false],["B大",221,842,false],["B肘区",377,728,false],["B",100,549,true],["B隧道",524,549,false],["ARamp",944,464,false],["B后点",98,439,false],["BWall",367,338,false],["中路Cannon",483,907,false],["中路下",718,1041,false],["A大厅",1012,1326,false],["AShop",1098,983,false],["A",1307,713,true],["APyramids",1219,675,false],["攻方",624,1258,true]]},
  Abyss: {"turn":1,"ppm":11.66,"points":[["A桥",676,55,false],["A连接",434,393,false],["A大厅",1117,341,false],["A大",912,277,false],["A",697,218,true],["攻方",1297,609,true],["A高台",705,367,false],["中路拐角",845,918,false],["B连接",446,953,false],["B大厅",1189,1146,false],["B大",898,1239,false],["BNest",971,1300,false],["中路下",787,767,false],["B",583,1236,true],["中路Catwalk",781,650,false],["BDanger",802,1402,false],["守方",105,609,true],["中路图书馆",650,758,false],["ASecret",271,280,false],["ASecurity",373,148,false],["中路上",443,630,false],["B高台",428,1178,false],["A通风",682,522,false]]},
  Lotus: {"turn":0,"ppm":10.37,"points":[["A上",1178,361,false],["A落差",1287,335,false],["A",1231,520,true],["AHut",1231,501,false],["A树屋",1231,684,false],["A门",1194,740,false],["A大",1086,773,false],["ARubble",1165,865,false],["ARoot",996,865,false],["A大厅",958,1043,false],["C大厅",491,1176,false],["BPillars",724,952,false],["B大",650,816,false],["C门",473,822,false],["B",724,661,true],["A连接",871,698,false],["B上层",812,525,false],["C瀑布",448,625,false],["C连接",512,544,false],["A楼梯",1055,465,false],["CMound",491,921,false],["C大",328,771,false],["C拐角",107,735,false],["C",213,629,true],["C走廊",213,502,false],["CGravel",473,395,false],["守方",831,317,true],["攻方",735,1176,true]]},
  Sunset: {"turn":0,"ppm":11.23,"points":[["BBoba",181,495,false],["中路Tiles",765,945,false],["B市场",338,765,false],["B",63,810,true],["B大",85,967,false],["B大厅",428,1124,false],["中路下",493,945,false],["中路庭院",585,810,false],["A大厅",945,945,false],["A大",967,787,false],["A连接",1057,495,false],["A",1079,630,true],["A肘区",1192,720,false],["AAlley",1124,361,false],["守方",497,315,true],["中路上",495,518,false],["攻方",675,1419,true]]},
  Pearl: {"turn":0,"ppm":11.23,"points":[["B走廊",135,477,false],["中路双门",759,791,false],["中路连接",894,640,false],["Defender Side水区",894,442,false],["守方",734,73,true],["AFlowers",973,279,false],["ASecret",1122,144,false],["ADugout",1349,459,false],["A",1317,576,true],["Defender SideRecords",527,311,false],["中路上",773,1086,false],["B隧道",450,311,false],["B高台",372,361,false],["A大",1121,604,false],["A餐厅",1008,821,false],["B连接",625,813,false],["A艺术",1075,807,false],["A连接",1117,639,false],["中路广场",655,1010,false],["中路Shops",529,1229,false],["BClub",529,1229,false],["BRamp",265,1123,false],["B大",200,864,false],["B",372,668,true],["BScreen",130,616,false],["攻方",624,1381,true]]},
  Summit: {"turn":0,"ppm":10.8,"points":[["中路下",697,600,false],["中路上",773,975,false],["A大厅",1000,1067,false],["A大",1000,816,false],["A花园",1140,581,false],["A",1321,581,true],["A艺术",1140,381,false],["A洞穴",1378,381,false],["A走廊",997,381,false],["A连接",938,519,false],["B大厅",417,856,false],["守方",735,106,true],["中路窗",697,470,false],["BGym",403,273,false],["BTrophy",465,430,false],["B高台",225,311,false],["B落差",76,346,false],["B",217,486,true],["B连接",476,600,false],["中路Fountain",735,797,false],["中路拐角",916,710,false],["中路Tiles",525,874,false],["B大",268,708,false],["攻方",57,1291,true]]},
  Icebox: {"turn":-1,"ppm":10.37,"points":[["B车库",515,568,false],["ABelt",575,1185,false],["ANest",756,1128,false],["APipes",709,1076,false],["A高台",1103,1107,false],["AScreen",1007,968,false],["A",994,1102,true],["攻方",201,846,true],["B黄箱",660,226,false],["B后点",1105,413,false],["B凹槽",562,330,false],["BGreen",590,485,false],["B走廊",979,408,false],["BHut",1119,586,false],["B厨房",1016,669,false],["BOrange",839,504,false],["B",930,260,true],["B雪人",1073,205,false],["BSnow Pile",922,623,false],["B管道",795,677,false],["守方",1396,828,true],["中路Blue",764,732,false],["中路Boiler",966,789,false],["中路Pallet",847,900,false],["BFence",1035,401,false]]},
  Corrode: {"turn":1,"ppm":10.08,"points":[["ACrane",355,271,false],["A肘区",549,157,false],["A连接",652,540,false],["A大厅",1020,283,false],["A大",881,122,false],["APocket",677,157,false],["A",574,371,true],["攻方",1330,723,true],["AYard",677,283,false],["B拱门",314,1044,false],["B肘区",463,1284,false],["B连接",574,850,false],["B大厅",1037,888,false],["B大",833,994,false],["中路下",775,707,false],["B",639,994,true],["B高台",463,1074,false],["守方",178,719,true],["中路楼梯",609,707,false],["中路窗",445,707,false],["中路上",574,707,false]]},
  Haven: {"turn":1,"ppm":10.8,"points":[["A花园",1069,591,false],["A连接",417,467,false],["A大厅",898,554,false],["A长廊",829,255,false],["ASewer",720,553,false],["A",578,244,true],["攻方",1289,737,true],["B后点",423,713,false],["B",578,722,true],["C连接",494,935,false],["C大厅",957,1103,false],["C长廊",928,1288,false],["C车库",711,906,false],["C窗",603,927,false],["C",601,1182,true],["C凹槽",866,1154,false],["守方",201,607,true],["中路双门",898,909,false],["中路庭院",850,729,false],["中路窗",973,715,false],["A高台",444,200,false]]}
}
// C, Q, E, X → [display name, tactical drawing template]
const catalog = [
  {"name":"盖可","en":"Gekko","role":4,"skills":{"C":["嗨爆全场","区","延迟爆炸"],"Q":["顽皮搭档","线","搭档路线"],"E":["炫晕光波","区","致盲搜索"],"X":["无敌超鲨","区","扑击拘束"]},"color":"#b7ef48"},
  {"name":"黑梦","en":"Fade","role":4,"skills":{"C":["黯兽","线","黯兽路线"],"Q":["幽爪","区","束缚"],"E":["诡眼","点","侦测"],"X":["夜临","墙","恐惧波"]},"color":"#9989d8"},
  {"name":"铁臂","en":"Breach","role":4,"skills":{"C":["剧震余波","墙","穿墙爆破"],"Q":["闪点爆破","点","闪光"],"E":["山崩地陷","墙","蓄力震荡"],"X":["惊雷卷地","墙","震荡波"]},"color":"#ff983f"},
  {"name":"钛狐","en":"Tejo","role":4,"skills":{"C":["潜袭爬虫","线","无人机"],"Q":["特快专递","区","震荡"],"E":["精准投放","区","导弹"],"X":["末日审判","墙","轰炸带"]},"color":"#ffc358"},
  {"name":"K/O","en":"KAY/O","role":4,"skills":{"C":["碎片溢出","区","脉冲伤害"],"Q":["闪存过载","点","闪光"],"E":["零点嗅探","区","压制"],"X":["无效命令","区","压制脉冲"]},"color":"#829aff"},
  {"name":"斯凯","en":"Skye","role":4,"skills":{"C":["愈生之息","区","治疗"],"Q":["辟林之虎","区","扑击震荡"],"E":["引路之隼","线","引导闪光"],"X":["追猎之灵","线","追踪路线"]},"color":"#84db64"},
  {"name":"猎枭","en":"Sova","role":4,"skills":{"C":["枭型无人机","线","无人机"],"Q":["雷击箭","区","电击"],"E":["寻敌箭","区","侦测"],"X":["狂猎之怒","墙","穿墙射线"]},"color":"#70d6ff"},
  {"name":"钢锁","en":"Deadlock","role":6,"skills":{"C":["阻域屏障","点","四向屏障"],"Q":["声感陷阱","墙","声感区"],"E":["重力捕网","区","束缚"],"X":["断魂索道","线","捕获"]},"color":"#b7eaff"},
  {"name":"尚勃勒","en":"Chamber","role":6,"skills":{"C":["贵宾限行","点","陷阱"],"Q":["金牌猎头","点","瞄准"],"E":["闪转自如","点","传送"],"X":["孤高火力","点","瞄准"]},"color":"#f3c779"},
  {"name":"零","en":"Cypher","role":6,"skills":{"C":["震慑绊线","墙","绊线"],"Q":["赛博囚笼","烟","视野遮挡"],"E":["战术监控","点","摄像头"],"X":["神经取析","点","遗体定位"]},"color":"#d7f3fa"},
  {"name":"奇乐","en":"Killjoy","role":6,"skills":{"C":["纳米蜂群","区","伤害"],"Q":["自动哨兵","点","陷阱"],"E":["哨戒炮台","扇","炮台视角"],"X":["全面封锁","区","拘束"]},"color":"#ffe342"},
  {"name":"维斯","en":"Vyse","role":6,"skills":{"C":["剃刀藤蔓","区","减速"],"Q":["裁断","墙","陷阱墙"],"E":["弧光玫瑰","点","闪光"],"X":["铁棘禁园","区","武器封锁"]},"color":"#d39ee2"},
  {"name":"禁灭","en":"Veto","role":6,"skills":{"C":["涡流折跃","点","传送"],"Q":["裂变残片","区","束缚"],"E":["噬源体","区","拦截"],"X":["完全进化","点","强化"]},"color":"#48e4bf"},
  {"name":"贤者","en":"Sage","role":6,"skills":{"C":["玉城","墙","冰墙"],"Q":["薄冰","区","减速"],"E":["逢春","点","治疗"],"X":["再起","点","复活"]},"color":"#68efd9"},
  {"name":"雷兹","en":"Raze","role":3,"skills":{"C":["花车巡游","区","爆炸"],"Q":["惊喜翻腾","点","推力"],"E":["彩雷飞溅","区","集束爆炸"],"X":["晚安焰火","区","爆炸"]},"color":"#ff742f"},
  {"name":"遐思","en":"Hush","role":3,"skills":{"C":["身随念动","线","锚点位移"],"Q":["灵光一念","点","闪光"],"E":["念落星移","区","震荡"],"X":["万念皆空","线","引导浮空"]},"color":"#f6a6cf"},
  {"name":"不死鸟","en":"Phoenix","role":3,"skills":{"C":["火冒三丈","墙","引导火墙"],"Q":["火热手感","区","燃烧"],"E":["闪光曲球","点","闪光"],"X":["再火一回","点","回归点"]},"color":"#ff4236"},
  {"name":"壹决","en":"Iso","role":3,"skills":{"C":["绝对屏障","墙","移动盾"],"Q":["稳态剥离","线","易伤"],"E":["战斗心流","点","护盾"],"X":["决斗通牒","墙","决斗区"]},"color":"#9777ff"},
  {"name":"霓虹","en":"Neon","role":3,"skills":{"C":["高速通道","墙","双墙通道"],"Q":["闪电弹球","区","震荡"],"E":["充能疾驰","线","疾驰"],"X":["超限暴走","点","强化"]},"color":"#428aff"},
  {"name":"夜露","en":"Yoru","role":3,"skills":{"C":["出其不意","线","分身"],"Q":["攻其不备","点","闪光"],"E":["不请自来","区","传送"],"X":["神鬼不觉","点","隐身"]},"color":"#536aff"},
  {"name":"幻棱","en":"Waylay","role":3,"skills":{"C":["光棱闪爆","区","阻滞"],"Q":["光速飞跃","线","位移"],"E":["溯流回光","点","回归点"],"X":["时光修罗场","墙","阻滞波"]},"color":"#ffe99a"},
  {"name":"芮娜","en":"Reyna","role":3,"skills":{"C":["睥睨","点","致盲"],"Q":["噬尽","点","治疗"],"E":["逐散","线","无敌位移"],"X":["女皇旨令","点","强化"]},"color":"#e95bff"},
  {"name":"捷风","en":"Jett","role":3,"skills":{"C":["瞬云","烟","烟雾"],"Q":["凌空","点","升空"],"E":["逐风","线","冲刺"],"X":["飓刃","点","飞刀"]},"color":"#93f6ff"},
  {"name":"迷核","en":"Miks","role":5,"skills":{"C":["电音脉冲","区","治疗或震荡"],"Q":["共振谐律","点","增益"],"E":["声波帷幕","烟","烟雾"],"X":["音脉强袭","扇","击退波"]},"color":"#ff79b2"},
  {"name":"海神","en":"Harbor","role":5,"skills":{"C":["乱涌","区","致盲"],"Q":["狂潮","墙","引导水墙"],"E":["海盾","烟","水盾"],"X":["怒涛","墙","浪潮"]},"color":"#487fff"},
  {"name":"蝰蛇","en":"Viper","role":5,"skills":{"C":["蛇吻","区","易伤"],"Q":["瘴云","烟","毒烟"],"E":["毒幕","墙","毒幕"],"X":["蝰腹","烟","毒雾"]},"color":"#86ec36"},
  {"name":"星礈","en":"Astra","role":5,"skills":{"C":["重力之阱","区","引力"],"Q":["新星脉冲","区","震荡"],"E":["星云","烟","星云"],"X":["宇宙分裂","墙","全图星墙"]},"color":"#b36aff"},
  {"name":"炼狱","en":"Brimstone","role":5,"skills":{"C":["振奋信标","区","增益"],"Q":["燃烧榴弹","区","燃烧"],"E":["空投烟幕","烟","烟雾"],"X":["天基光束","区","轨道打击"]},"color":"#ff8845"},
  {"name":"暮蝶","en":"Clove","role":5,"skills":{"C":["虹吸","点","强化"],"Q":["整蛊","区","衰变"],"E":["霞染","烟","烟雾"],"X":["化蝶","点","复活"]},"color":"#f899ee"},
  {"name":"幽影","en":"Omen","role":5,"skills":{"C":["践影","点","传送"],"Q":["暗魇","墙","致盲"],"E":["黑瘴","烟","烟雾"],"X":["离魂","点","传送"]},"color":"#837aff"}
]

const specs = {}
function circle(id,source,r,inner=0,cast=0,life=0,note=''){
  specs[id]={source,r,inner,cast,life,note}
}
function strip(id,source,length,width,offset=0,min=length){
  specs[id]={source,length,width,offset,min}
}
circle('盖可C','Mosh_Pit',6.2,5.5)
circle('黑梦Q','Seize',6.58)
circle('黑梦E','Haunt',30,0,0,1.5,'侦测上限')
circle('钛狐Q','Special_Delivery',5.25,1.25)
circle('钛狐E','Guided_Salvo',4.5,2.5,45)
circle('K/OC','FRAG-ment',4,1,0,4)
circle('K/OE','ZERO-point',15)
circle('K/OX','NULL-cmd',42.5,0,0,12,'脉冲')
circle('斯凯C','Regrowth',18)
circle('猎枭Q','Shock_Bolt',4,1.5)
circle('猎枭E','Recon_Bolt',30,0,0,0,'侦测上限')
circle('钢锁E','GravNet',6.5)
circle('尚勃勒E','Rendezvous',18,0,0,0,'传送锚点')
circle('尚勃勒C','Trademark',10,0,12,0,'搜索')
circle('零Q','Cyber_Cage',3.72,0,0,7.25)
circle('奇乐C','Nanoswarm',4.5,0,0,5)
circle('奇乐Q','Alarmbot',5.5,0,10,0,'侦测')
circle('奇乐X','Lockdown',32.5)
circle('维斯C','Razorvine',6.25)
circle('维斯X','Steel_Garden',28)
circle('禁灭E','Interceptor',18,0,7)
circle('禁灭Q','Chokehold',6.58)
circle('雷兹Q','Blast_Pack',5,2)
circle('雷兹E','Paint_Shells',5.5,2.5,0,0,'主雷')
circle('不死鸟Q','Hot_Hands',4.5,0,0,4)
circle('霓虹Q','Relay_Bolt',5)
circle('幻棱C','Saturate',6)
circle('捷风C','Cloudburst',3.35,0,0,2.5)
circle('迷核C','M-pulse',5.5)
circle('迷核E','Waveform',4.72,0,55.5,16.75)
circle('海神C','Storm_Surge',6)
circle('海神E','Cove',4.6,0,80,19.25)
circle('蝰蛇C','Snake_Bite',4.5,0,0,6.5)
circle('蝰蛇Q','Poison_Cloud',4.5)
circle('蝰蛇X','Viper%27s_Pit',9,0,7.25,0,'最大包络')
circle('星礈C','Gravity_Well',4.75)
circle('星礈Q','Nova_Pulse',4.75)
circle('星礈E','Nebula_/_Dissipate',4.75,0,0,14.25)
circle('炼狱C','Stim_Beacon',6,0,0,12)
circle('炼狱Q','Incendiary',4.5,0,0,8)
circle('炼狱E','Sky_Smoke',4.15,0,55,19.25)
circle('炼狱X','Orbital_Strike',9,0,60,3,'全尺寸')
circle('暮蝶Q','Meddle',4)
circle('暮蝶E','Ruse',4,0,60,14,'存活')
circle('幽影E','Dark_Cover',4.1,0,80,15)
strip('贤者C','Barrier_Orb',10.4,1.5)
strip('铁臂E','Fault_Line',56,8,8,8)
strip('铁臂X','Rolling_Thunder',32,18,8)
strip('铁臂C','Aftershock',10,6)
strip('猎枭X','Hunter%27s_Fury',66,3.52)
strip('海神X','Reckoning',34,21,8)
specs['迷核X']={source:'Bassquake',sector:60,reach:40}
circle('盖可E','Dizzy',45,0,0,0,'侦测上限')
circle('盖可X','Thrash',5,0,0,0,'扑击')
circle('斯凯Q','Trailblazer',3.5,0,0,0,'扑击')
circle('禁灭C','Crosscut',30,0,20,0,'传送')
circle('雷兹C','Boom_Bot',6,2,0,0,'爆炸')
circle('雷兹X','Showstopper',7,4)
circle('夜露E','Gatecrash',4,0,0,0,'侦测')
strip('黑梦X','Nightfall',40,20)
strip('钛狐X','Armageddon',32,12)
specs['钛狐X'].cast=52.5
strip('壹决X','Kill_Contract',36,15)
strip('幻棱X','Convergent_Paths',36,13.5,3)
strip('幽影Q','Paranoia',25,8.6)
strip('壹决Q','Undercut',34.875,6)
strip('钢锁Q','Sonic_Sensor',9,8)
strip('维斯Q','Shear',12,1,0,1)
Object.assign(specs['维斯Q'],{cast:15,life:6})
specs['奇乐E']={source:'Turret',sector:100,cast:4.5}
const specialSkills={
  猎枭Q:{type:'bounce',count:2,optional:true},
  猎枭E:{type:'bounce',count:2,optional:true},
  钛狐Q:{type:'bounce',count:1,optional:true},
  霓虹Q:{type:'bounce',count:1,both:true},
  钢锁X:{type:'bounce',count:1,max:40,r:6.5},
  夜露Q:{type:'bounce',count:1},
  捷风C:{type:'flight',tip:'引导烟雾 · 终点半径 3.35 m'},
  黑梦C:{type:'flight',max:25,life:2.5,tip:'搜索路线示意'},
  猎枭C:{type:'flight',life:7,tip:'遥控无人机 · 7 s'},
  钛狐C:{type:'flight',life:6,r:16,tip:'遥控无人机 · 脉冲半径 16 m'},
  斯凯Q:{type:'flight',life:6,tip:'遥控路线 · 终点半径 3.5 m'},
  盖可X:{type:'flight',life:6,tip:'遥控路线 · 终点半径 5 m'},
  铁臂Q:{type:'point',tip:'穿墙闪光 · 施放 35 m',cast:35},
  零E:{type:'point',tip:'摄像头 · 施放 20 m',cast:20},
  零X:{type:'point',tip:'选择遗体 · 施放 18 m',cast:18},
  维斯E:{type:'point',tip:'墙面闪光 · 施放 20 m',cast:20},
  贤者X:{type:'point',tip:'选择队友遗体 · 施放 12 m',cast:12},
  芮娜C:{type:'point',tip:'眼球 · 施放 10 m · 1.6 s',cast:10,life:1.6},
  斯凯E:{type:'guide',max:36,life:2,flight:true},
  遐思X:{type:'flight',life:6,tip:'鼠标引导 · 终点引爆 · 路径示意'},
  霓虹C:{type:'lane',tip:'双墙间距 3.5 m · 向前最多 45 m · 4 s',life:4},
  星礈X:{type:'divide',tip:'点击锚点，再点第二点确定全图分界线 · 21 s',life:21},
  蝰蛇E:{type:'screen',tip:'直线毒幕 · 60 m'},
  钢锁C:{type:'mesh',tip:'四向屏障 · 每臂 10 m · 30 s',life:30},
  海神Q:{type:'guide',max:60,life:15},
  不死鸟C:{type:'guide',max:21,life:8},
  捷风E:{type:'dash',tip:'基础冲刺 11 m'},
  零C:{type:'wire',tip:'绊线最长 15 m · 施放 20 m',cast:20},
  幽影C:{type:'point',tip:'传送落点 · 施放 15 m',cast:15},
  不死鸟X:{type:'point',tip:'回归点 · 10 s',life:10},
  芮娜E:{type:'move',tip:'无敌位移 · 1.5 s',life:1.5}
}
function rotatePoint([x,y],n){
  switch((n+4)%4){
    case 1:return [S-y,x]
    case 2:return [S-x,S-y]
    case 3:return [y,S-x]
    default:return [x,y]
  }
}
// Work in the same raw 1440-unit coordinate space as the sight mask.
// Estimate the wall normal over neighbouring pixels to smooth diagonal edges.
function wallNormal(mask,x,y,dx,dy){
  let nx=0,ny=0
  for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
    const a=(x>>1)+i,b=(y>>1)+j
    if(i*i+j*j<=10&&a>=0&&a<720&&b>=0&&b<720&&mask[b*720+a]){
      nx+=i;ny+=j
    }
  }
  const length=Math.hypot(nx,ny)
  if(nx*dx+ny*dy<=length*.05)return [dx,dy]
  return [nx/length,ny/length]
}
function reflectPath(mask,start,target,count,cap=Infinity){
  const path=[start]
  let [x,y]=start,dx=target[0]-x,dy=target[1]-y
  const distance=Math.hypot(dx,dy)
  if(!distance)return path
  dx/=distance;dy/=distance
  let left=Math.min(distance,cap)
  const blocked=(x,y)=>mask&&mask[(y>>1)*720+(x>>1)]
  const inside=(x,y)=>x>=0&&x<S&&y>=0&&y<S
  if(!inside(x,y)||blocked(x,y))return path
  while(left>1e-6){
    const step=Math.min(1,left),u=x+step*dx,v=y+step*dy
    if(!inside(u,v))break
    if(blocked(u,v)){
      if(!count||Math.hypot(x-path[path.length-1][0],y-path[path.length-1][1])<1)break
      // Centre on the free side so a one-pixel wall has a nonzero normal.
      const [nx,ny]=wallNormal(mask,x,y,dx,dy),dot=dx*nx+dy*ny
      dx-=2*dot*nx;dy-=2*dot*ny
      path.push([x,y]);count--
    }else{
      x=u;y=v;left-=step
    }
  }
  if(Math.hypot(x-path[path.length-1][0],y-path[path.length-1][1])>1e-6)path.push([x,y])
  return path
}

// The 720² raster is always in unrotated map coordinates. One cell is two board units.
const grid=720
let clearance=null,nearest=null,routeCache=new WeakMap()
const cell=([x,y])=>Math.floor(y/2)*grid+Math.floor(x/2)
const center=i=>[2*(i%grid)+1,2*Math.floor(i/grid)+1]
// Placement and movement use the original 50% footprint, not the display radius.
const placementRadius=12
const threshold=()=>placementRadius+4
function resetBounds(){
  clearance=nearest=null
  routeCache=new WeakMap()
}
function setBounds(pixels){
  resetBounds()
  // A conservative distance transform. Weights 1.84 and 2.60 keep the
  // octagonal approximation within Euclidean distance in board units.
  const min=Math.min
  const d=clearance=new Float32Array(grid*grid)
  for(let y=0;y<grid;y++){
    for(let x=0;x<grid;x++){
      const i=y*grid+x
      if(!x||!y||x===grid-1||y===grid-1||pixels[i*4+3]<128)continue
      d[i]=min(d[i-1]+1.84,d[i-grid]+1.84,d[i-grid-1]+2.60,d[i-grid+1]+2.60)
    }
  }
  for(let i=d.length-grid-2;i>grid;i--){
    if(d[i])d[i]=min(d[i],d[i+1]+1.84,d[i+grid]+1.84,d[i+grid-1]+2.60,d[i+grid+1]+2.60)
  }
}
function legalPoint(p){
  return !!clearance&&p[0]>=0&&p[1]>=0&&p[0]<S&&p[1]<S&&clearance[cell(p)]>=threshold()
}
// Cache legal horizontal spans once per map and marker radius. Compare against
// the original release position, even when it is outside the canvas.
function snapPoint(p){
  if(!clearance)return null
  if(legalPoint(p))return p
  if(!nearest){
    nearest=[]
    const limit=threshold()
    for(let y=0;y<grid;y++){
      let start=-1
      for(let x=0;x<=grid;x++){
        if(x<grid&&clearance[y*grid+x]>=limit){
          if(start<0)start=x
        }else if(start>=0){
          // Cell rectangles are half open. Keep the result just inside.
          nearest.push([start*2,x*2-1e-5,y*2,y*2+2-1e-5])
          start=-1
        }
      }
    }
  }
  const [x,y]=p
  let best=Infinity,point=null
  for(const [left,right,top,bottom] of nearest){
    const v=Math.max(top,Math.min(bottom,y))
    const dy=(v-y)**2
    if(dy>=best)continue
    const u=Math.max(left,Math.min(right,x))
    const distance=dy+(u-x)**2
    if(distance<best){best=distance;point=[u,v]}
  }
  return point
}

function sightDistance(mask,x,y,angle,limit,smokes,walls=[]){
  const dx=Math.cos(angle),dy=Math.sin(angle)
  for(const [[a,b],[u,v]] of walls){
    const wx=u-a,wy=v-b,det=dx*wy-dy*wx
    if(Math.abs(det)<1e-9)continue
    const t=((a-x)*wy-(b-y)*wx)/det,h=((a-x)*dy-(b-y)*dx)/det
    if(t>0&&t<limit&&h>=0&&h<=1)limit=t
  }
  for(const [u,v,r] of smokes){
    const a=u-x,b=v-y,along=a*dx+b*dy,disc=r*r-(a*dy-b*dx)**2
    if(a*a+b*b<r*r)return 0
    if(along>0&&disc>=0)limit=Math.min(limit,along-Math.sqrt(disc))
  }
  for(let d=2;d<limit;d+=3){
    const u=x+dx*d,v=y+dy*d
    if(u<0||v<0||u>=S||v>=S||mask?.[(v>>1)*720+(u>>1)])return d
  }
  return limit
}
function trace(a,b){
  const dx=b[0]-a[0],dy=b[1]-a[1]
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dy)))
  const min=threshold()
  for(let j=1;j<=n;j++){
    const x=a[0]+dx*j/n,y=a[1]+dy*j/n
    if(x<0||y<0||x>=S||y>=S||!clearance||clearance[(y>>1)*grid+(x>>1)]<min)
      return [a[0]+dx*(j-1)/n,a[1]+dy*(j-1)/n]
  }
  return b
}
// For blocked keyframe transitions, route through the eroded walkable area.
// Keep the result for the lifetime of the two immutable frames.
function routeBetween(a,b){
  const cached=routeCache.get(a)
  if(cached?.target===b)return cached.path
  const start=a.p[0],end=b.p[0]
  let path=[]
  if(legalPoint(start)&&legalPoint(end)){
    if(trace(start,end)===end)path=[start,end]
    else path=detour(start,end)
  }
  routeCache.set(a,{target:b,path})
  return path
}
function detour(start,end){
  const from=cell(start),to=cell(end),min=threshold()
  const parent=new Int32Array(clearance.length),queue=new Int32Array(clearance.length)
  queue[0]=from;parent[from]=from
  let tail=1
  const offsets=[-1,1,-grid,grid]
  for(let head=0;head<tail&&!parent[to];head++){
    const i=queue[head]
    for(let k=0;k<4;k++){
      const j=i+offsets[k]
      if(!parent[j]&&clearance[j]>=min){parent[j]=i;queue[tail++]=j}
    }
  }
  if(!parent[to])return []
  const raw=[end]
  for(let i=parent[to];i!==from;i=parent[i])raw.push(center(i))
  raw.push(start);raw.reverse()
  const path=[start]
  for(let i=0;i<raw.length-1;){
    let j=i+1
    let stride=2
    while(i+stride<raw.length&&trace(raw[i],raw[i+stride])===raw[i+stride]){
      j=i+stride;stride*=2
    }
    for(stride>>=1;stride;stride>>=1){
      if(j+stride<raw.length&&trace(raw[i],raw[j+stride])===raw[j+stride])j+=stride
    }
    path.push(raw[j]);i=j
  }
  return path
}
function pointOnRoute(a,b,t){
  const path=routeBetween(a,b)
  if(!path.length)return t<1?a.p[0]:b.p[0]
  let total=0
  const lengths=[]
  for(let i=1;i<path.length;i++){
    const d=Math.hypot(path[i][0]-path[i-1][0],path[i][1]-path[i-1][1])
    lengths.push(d);total+=d
  }
  let remaining=t*total
  for(let i=0;i<lengths.length;i++){
    const d=lengths[i]
    if(d&&remaining<=d){
      const p=path[i].map((x,j)=>x+(path[i+1][j]-x)*remaining/d)
      return legalPoint(p)?p:trace(path[i],p)
    }
    remaining-=d
  }
  return b.p[0]
}

function framePlan(frames,lengths){
  const entries=[]
  let total=0
  for(let i=0;i<10;i++)if(frames[i].length){
    entries.push({i,start:total})
    total+=lengths[i]
  }
  return {entries,total}
}
function tracks(items){
  const counts=new Map(),result=new Map()
  for(const o of items)if(o.t==='站位'){
    const group=o.color+':'+o.hero,n=counts.get(group)||0
    counts.set(group,n+1)
    result.set(o.id||group+':'+n,o)
  }
  return result
}
function tweenActor(a,b,t,facing){
  if(!b)return a
  const delta=facing(b)-facing(a)
  return {...a,p:[pointOnRoute(a,b,t)],
    angle:facing(a)+Math.atan2(Math.sin(delta),Math.cos(delta))*t}
}
function sampleFrames(time,plan,frames,lengths,step,facing,lifetime){
  const {entries}=plan
  let j=entries.length-1
  while(j>=0&&entries[j].start>time)j--
  if(j<0)return {i:step,objects:[]}
  const {i,start}=entries[j],items=frames[i]
  const t=Math.min(1,(time-start)/lengths[i])
  const target=tracks(frames[entries[j+1]?.i]||[])
  const objects=items.filter(o=>{
    if(o.t==='站位')return false
    const life=lifetime(o)
    if(!life||!o.id)return true
    let k=j
    while(k>0&&frames[entries[k-1].i].some(prev=>prev.id===o.id))k--
    return time-entries[k].start<life
  })
  for(const [id,a] of tracks(items))objects.push(tweenActor(a,target.get(id),t,facing))
  return {i,objects}
}
if(typeof module!=='undefined')module.exports={framePlan,sampleFrames,sightDistance,S,maps,catalog,geography,specs,specialSkills,rotatePoint,reflectPath,setBounds,snapPoint,legalPoint}
