// 网站的示例资料。修改内容、图片路径或简历后，刷新 index.html 即可查看。
window.portfolio = {
  name: '龚鑫', english: 'GONG XIN', initials: 'GX', location: '天津',
  title: 'AIGC 制作专员', role: 'AI VIDEO CREATOR',
  email: '480109954@qq.com', phone: '18001523060',
  // 清空图形标志或签名路径可以使用对应的姓名文字。
  logo: 'gx-logo.svg',
  // 三个独立图片路径留空时使用内置示例插画。工牌和立体照推荐透明背景的 PNG。
  badgePhoto: '', pixelPhoto: '', popPhoto: '',
  signature: 'gong-xin-signature.svg',
  resume: 'Gong-Xin.pdf',
  sample: true,
  bio: '我是龚鑫，现住天津，一名专注于 AI 影视创作的 AIGC 制作专员，拥有海外真人短剧、国内精品短剧及 AI 动画漫剧制作经验。熟悉掌握制作的各个环节，从剧本围读到剧本拆解、美术设定、分镜设计到 AI 视频生成及后期剪辑的完整制作流程，注重镜头语言、画面质感与故事叙事的统一。',
  experience: [
    {date:'AI SHORT DRAMA', position:'AI 真人短剧制作', text:'参与多个项目的国内外 AI 真人短剧制作，负责剧本拆解、分镜设计及镜头生成。通过优化提示词、首尾帧与多参考图控制，解决人物一致性、动作衔接及空间连续性问题。'},
    {date:'AI ANIMATION', position:'AI 动画漫剧制作', text:'参与迪士尼风格及日系漫剧创作，负责剧本围读、角色设定、场景搭建、道具设计与画面生成，结合剧情节奏与人物情绪，完成不同的视觉呈现。'},
    {date:'AI WORKFLOW', position:'AIGC 制作与流程优化', text:'熟练运用即梦、可灵、Vidu、MiniMax、Midjourney、GPT等工具，完成素材生成、筛选、修复与优化，整理角色资产及提示词模板库，配合团队完成后期制作与成片交付。'}
  ],
  projects: [
    {name:'Narrative', title:'影叙・项目', category:'Project',
     image:'cases-narrative.webp', thumbnail:'thumb-narrative.webp', preview:'cases-narrative-preview.webp', alt:'影叙・项目，18 张海报合集',
     intro:'一组由 18 张海报组成的叙事视觉作品，涵盖奇幻、爱情、悬疑与动画题材。',
     // 单张原图按合集位置填写，先从左到右，再从上到下。
     gallery:{columns:6, rows:3, previews:window.narrativePreviews, files:[
       'narrative-01.webp','narrative-02.webp','narrative-03.webp',
       'narrative-04.webp','narrative-05.webp','narrative-06.webp',
       'narrative-07.webp','narrative-08.png','narrative-09.webp',
       'narrative-10.webp','narrative-11.webp','narrative-12.webp',
       'narrative-13.png','narrative-14.png','narrative-15.webp',
       'narrative-16.webp','narrative-17.webp','narrative-18.webp'
     ], titles:[
       'The Enchanting Rapture', 'Love in Chapter 48', 'The 7th Gondola',
       'My Husband Isn’t Human', 'The Mafia King Who Married Me', 'The King of Chauvinism in a Woman’s World',
       'The Deep Sea’s Vow', 'The Pharaoh Kneels for No One but Her', 'Kiss to Revenge: The Billionaire’s Secret Weapon',
       'Betrayed Wife, Cupid’s Vengeful Crew', '黒崎隼人 仁義の人事部長', '奴隷妻は令嬢として蘇る',
       'Daddy, Your Baby Panther Is Here', 'My Three Mafia Brothers Don’t Know I’m a Dragon', 'Rose of France, Dukes All Fall for Her',
       'My Mind Reading Billionaire', 'Billionaire’s Telepathic Dog', 'Bow to the Demon Father'
     ]}},
    {name:'Overseas', title:'海外・精品短剧', category:'Curated Short Drama',
     label:'AI SHORT DRAMA', heading:'AI Drama　海外·精品短剧',
     image:'cases-overseas.png', thumbnail:'thumb-overseas.webp', alt:'海外·精品短剧，蓝裙女孩走向云海与棋盘尽头的城市',
     media:[
       ['01','My Husband Isn’t Human','EP01','01:46'],
       ['02','The Mafia King Who Married Me','EP12','02:38'],
       ['03','Love in Chapter 48','EP08','01:25'],
       ['04','The 7th Gondola','EP04','00:48'],
       ['05','The Deep Sea’s Vow','EP57','01:26'],
       ['06','神父','EP01','01:17'],
       ['07','Yes, Chef','EP01','01:06'],
       ['08','狼人','EP01','02:22']
     ].map(([id,title,episode,duration])=>({
       title,episode,duration,video:'drama-v2-'+id+'.mp4',poster:'drama-'+id+'.jpg'
     })),
     intro:'聚焦海外AI短剧创作，涵盖欧美真人、都市情感、暗黑奇幻及古代史诗等多种题材与视觉风格。',
     detail:'以海外市场的审美偏好与内容传播需求为出发点，运用生成式AI技术，贯穿角色塑造、场景搭建、分镜设计与动态影像生成等环节，探索人工智能在影视叙事与视觉表达中的更多可能。',
     role:'AI短剧制作、影视美术、分镜设计', tools:'AIGC · Visual Storytelling'},
    {name:'Ukiyo', title:'浮绘・动画剧集', category:'Animated Series',
     label:'AI ANIMATION SERIES', heading:'AI Animation　浮绘・动画剧集',
     image:'cases-ukiyo.png', thumbnail:'thumb-ukiyo.webp', alt:'浮绘・动画剧集，动画师们在工作室的多台屏幕前绘制角色与分镜',
     mediaType:'动画', mediaUnit:'集',
     media:[
       ['01','极道','EP01','01:32'],
       ['02','极道','EP02','01:33'],
       ['03','失忆','EP01','03:04'],
       ['04','失忆','EP25','02:46'],
       ['05','失忆','EP26','02:08'],
       ['06','The Enchanting Rapture','EP01','01:36'],
       ['07','The Enchanting Rapture','EP02','01:11'],
       ['08','The Enchanting Rapture','EP03','01:02']
     ].map(([id,title,episode,duration])=>({
       title,episode,duration,video:'animation-'+id+'.mp4',poster:'animation-'+id+'.jpg'
     })),
     intro:'聚焦AI动画与漫剧创作，涵盖日系动漫、迪士尼风格、都市幻想及异世界冒险等多种题材。',
     detail:'以故事叙事与动画美学为核心，运用生成式AI技术，贯穿角色设定、场景绘制、分镜设计与动态演绎等环节，注重画面表现力与剧情节奏，探索AI技术与传统动画艺术融合的更多可能。',
     role:'AI漫剧制作、动画美术、分镜设计', tools:'AIGC · Animation & Storytelling'},
    {name:'Huaxu', title:'华叙・精品剧', category:'Premium Drama Series',
     label:'SHORT DRAMA DESIGN', heading:'华叙・精品剧', subtitle:'Huaxu / Premium Drama Series',
     image:'cases-huaxu.png', thumbnail:'thumb-huaxu.webp', alt:'华叙・精品剧，霓虹夜色中手托金色星环的外卖员和银发女神',
     feature:{title:'漫剧热榜', image:'cases-huaxu-chart.png', alt:'漫剧热榜，《我在都市送外卖，客户都是神魔》登顶腾讯火龙漫剧 APP 热播榜'},
     mediaUnit:'集',
     media:['01:33','01:40','01:53','01:54','01:31','01:24','01:57','01:43'].map((duration,i)=>{
       const id=String(i+1).padStart(2,'0');
       return {title:'我在都市送外卖，客户都是神魔',episode:'EP'+id,duration,
         video:'huaxu-'+id+'.mp4',poster:'huaxu-'+id+'.jpg'};
     }),
     intro:'当外卖订单跨越人间、天庭与地府，一个普通外卖员的命运将发生怎样的改变？',
     detail:'被生活逼入绝境意外绑定三界系统的底层外卖员，从此穿梭于神魔之间。为孙悟空送蟠桃，为阎王爷送魂魄，在一次次生死配送中获得超凡力量，开启逆天改命的传奇人生。',
     role:'男频爽剧、都市奇幻', tools:'超凡系统· 三界配送 · 逆袭成长'},
    {name:'Art', title:'美术・设定集', category:'Artbook', heading:'美术・设定集', label:'Art / Artbook',
     image:'cases-artbook.webp', thumbnail:'thumb-artbook.webp', alt:'美术设定集（部分），米白纸面上的建筑手稿和蓝色线条',
     // 每组先放 00 海报，再按原文件编号翻阅设定图。相同的海报与 01 共用资源。
     book:[
       ['01','冷血','narrative-04.webp',''],
       ['02','教父','narrative-05.webp','tight'],
       ['03','都市外卖','artbook-03-00.webp','compact'],
       ['04','爱神','narrative-10.webp','compact'],
       ['05','第四十八章','narrative-02.webp','']
     ].map(([id,title,poster,fit])=>({
       title,poster,fit,
       sheets:['01','02','03','04','05'].map(n=>'artbook-'+id+'-'+n+'.webp')
     }))}
  ]
};
