import {tr} from './language.js';

export const order=['profile','question','research','home',1,2,3,4];

export function pages(){
  const overview=tr('Choose <b>Overview</b> to see the whole room and <b>Enter</b> to step back inside.','点<b>全景</b>看整层，点<b>进入室内</b>回到房间。');
  return {
    profile:{
      title:tr('About me','关于我'), heading:tr('Yuwei Yang','杨雨薇'),
      story:[
        tr('You can call me Sylvia. I’m a second-year Artificial Intelligence Technology student at Xiamen University Malaysia. I live in Kuala Lumpur.',
           '也可以叫我 Sylvia。我是厦门大学马来西亚分校人工智能专业（AIT）大二学生，住在吉隆坡。'),
        tr('I built this little tower in Three.js. I wanted a place to read over tea, with climbing roses outside and the warm woodwork of an English country house.',
           '我用 Three.js 搭了这座小塔。我想有个喝茶读书的地方，墙外有攀援的蔷薇，屋里是我喜欢的英式木作。'),
        tr('I’m interested in world models. How can a robot use what it sees to decide where to move next?',
           '我关注世界模型，想知道机器人怎样利用眼前的画面，决定下一步往哪里走。')
      ],
      links:[['https://github.com/yyuwei66-sketch','GitHub']]
    },
    question:{
      title:tr('World models','世界模型'),heading:tr('Which way past the table?','从茶几哪边绕过去？'),
      story:[
        tr('Seeing a 3D world take shape from a few photos first drew me to world models. I kept wondering what a robot could do with that world.',
           '第一次看到几张照片生成一个三维世界时，我就对世界模型产生了兴趣。我想知道，机器人能用这个世界做什么？'),
        tr('Imagine a robot at the parlor door, heading for the window. The table hides part of the floor. If it turns left, will the armchair block its path?',
           '想象一台机器人停在会客厅门口，要去花窗旁。茶几挡住了部分地面。如果向左转，扶手椅会挡路吗？'),
        tr('I’d like to predict the view after each possible move, then test whether those predictions help the robot reach the window with fewer collisions.',
           '我想让模型分别预测执行不同动作后会看到什么，再比较机器人到达窗边的成功率和碰撞次数。')
      ]
    },
    research:{
      title:tr('Selected work','研究与项目'),heading:tr('Flight paths','从飞行轨迹中学习'),
      story:[
        tr('We used a self-supervised Transformer to encode flight paths, then measured air traffic complexity using correlation dimension.',
           '怎样衡量一片空域里的交通复杂度？我们用自监督 Transformer 学习飞行轨迹的表征，再用关联维数度量复杂度。'),
        tr('I worked on training, experiment design and analysis as a co-first author. AICAP accepted our paper.',
           '作为共同第一作者，我参与了模型训练、实验设计、结果分析和可视化。论文已被 AICAP 录用。'),
        tr('<b>NavKit</b> · I built a tool that checks robot hardware specifications against technical documents and flags incompatibilities.',
           '<b>NavKit</b> · 我还做了一个机器人硬件选型工具，依据技术文档核对设备规格，标出不兼容的要求。')
      ],
      links:[['https://github.com/Azdmjiny/TrajComplex',tr('Trajectory code ↗','轨迹研究代码 ↗')]]
    },
    home:{
      title:tr('The tower','小塔'),heading:tr('Building the tower','搭建小塔'),
      story:[tr('I designed the rooms and combined procedural woodwork with Tripo 3D assets in Three.js. Look through the study window as you enter. The desk you see is the one you’ll sit at.',
        '我设计了四层空间，在 Three.js 里把用代码生成的木作和 Tripo 三维资产组合起来。进二楼时，留意窗后的书桌，待会儿你会坐到那张桌前。')],
      steps:[tr('Drag to turn the tower. Tap any floor to enter.','拖动小塔旋转，点任意一层进入。'),tr('Open the book in each room for its story and controls.','在房间里打开这本书，能读到这一层的故事和操作方法。')]
    },
    1:{
      title:tr('Parlor','会客厅'),
      story:[tr('I like to read with a cup of tea. If I could pick one seat in this room, it would be the one by the roses.','我喜欢一边喝茶一边看书。要在会客厅选个座位，我会坐在能看到蔷薇的窗边。')],
      steps:[tr('Tap the tea table, sofa, fireplace or window to walk over.','点茶几、沙发、壁炉或花窗，走到它旁边。'),tr('Hold the latch to open or close the window.','到了窗边，长按窗扣开窗或关窗。'),tr('Drag to look around. Scroll or pinch to zoom.','拖动画面环顾，滚轮或双指缩放。')]
    },
    2:{
      title:tr('Study','书房'),
      story:[tr('I first tried programming in my first year at university. Python was my first language. Here’s a line you can try at my desk.','大一上编程课时，我第一次接触编程，学的第一门语言是 Python。在我的书桌前，你也可以试着写一行。')],
      steps:[tr('Tap the glowing keys or type on your keyboard. You can skip Shift.','点发光的按键，或用键盘输入。标点可以不按 Shift。'),tr('Press ↵ to run <code>print("Hello, World!")</code>. Use ↻ to start over.','按 ↵ 运行 <code>print("Hello, World!")</code>，点 ↻ 重试。'),overview]
    },
    3:{
      title:tr('Robot workshop','机器人工作室'),
      story:[tr('One summer, I wired up a little robot with infrared sensors. Now I’m curious about what a robot could learn by predicting the view after a turn.','暑假里，我亲手接过电路，装了一台带红外传感器的小机器人。现在我好奇，如果它能预测转弯后会看到什么，它会怎么选路？')],
      steps:[tr('Choose <b>Build a robot</b>. Drag the five parts into place or tap each one.','点<b>组装机器人</b>，拖动五个零件到相应位置，也可以逐个点一下。'),tr('Close the assembly view and your robot stays in the room.','装好后退出拼装，机器人会留在房间里。'),overview]
    },
    4:{
      title:tr('Observatory','观星台'),
      story:[tr('Gemini is my sign. I put it here because I love how easy it is to lose track of time looking at the stars.','双子座是我的星座。我把它留在塔顶，因为我很喜欢仰望星空时，慢慢忘记时间的感觉。')],
      steps:[tr('Tap <b>Stargaze</b> or the telescope.','点<b>观星</b>或望远镜。'),tr('Swipe or use the arrow keys to scan the sky.','左右滑动或按方向键寻找双子座。'),tr('Light both stars, blue <b>Castor</b> and golden <b>Pollux</b>, to reveal Gemini.','点亮蓝色的<b>北河二</b>和金色的<b>北河三</b>，双子座就会显现。')]
    }
  };
}
