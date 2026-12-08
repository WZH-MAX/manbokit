// All 10 hash routes (#parts .. #drive), board-aware checklists, pin maps, firmware code, and flowchart nodes.

export const STEP_ROUTES = [
  { id: 'parts', num: '01', hash: '#parts' },
  { id: 'frame', num: '02', hash: '#frame' },
  { id: 'legs', num: '03', hash: '#legs' },
  { id: 'driver', num: '04', hash: '#driver' },
  { id: 'controller', num: '05', hash: '#controller' },
  { id: 'face', num: '06', hash: '#face' },
  { id: 'power', num: '07', hash: '#power' },
  { id: 'wiring', num: '08', hash: '#wiring' },
  { id: 'code', num: '09', hash: '#code' },
  { id: 'drive', num: '10', hash: '#drive' },
];

export function getSteps(board = 'stm32', lang = 'zh') {
  const zh = lang === 'zh';
  const isStm = board === 'stm32';

  return [
    {
      id: 'parts',
      num: '01',
      hash: '#parts',
      short: zh ? '清点零件' : 'Parts',
      kicker: zh ? '准备工作 · 第 1 步 / 共 10 步' : 'GET READY · STEP 1 OF 10',
      title: zh ? '清点四足桌面宠零件' : 'GATHER THE PARTS',
      intro: zh
        ? '桌面版曼波/哈基米机械狗采用 8 自由度（每条腿 2 个 MG90S 舵机）+ OLED 表情屏架构。在绿色切割垫上清点全部零件，悬停行可高亮对应 3D 模型，点击零件可查看参数。'
        : 'Everything for an 8-DOF Manbo/Hakimi quadruped pet with an animated OLED face. Hover a row to locate it on the mat, or click any part for specs.',
      tools: zh
        ? ['十字螺丝刀 (PH0)', '尖嘴钳 / 剥线钳', '电烙铁与焊锡', '3M 双面泡棉胶', 'ST-Link V2 / USB 数据线', '电脑 (STM32CubeIDE / Arduino IDE)']
        : ['Phillips screwdriver (PH0)', 'Needle-nose pliers', 'Soldering iron & solder', 'Double-sided foam tape', 'ST-Link V2 / USB cable', 'PC with STM32CubeIDE / Arduino IDE'],
      note: zh
        ? '安全提示：18650 锂电池短路电流极大，请务必使用带保护板的电芯，并在全部接线复核无误后再打开总开关。'
        : 'Safety: Use protected 18650 cells and double-check 5V/GND polarity before flipping the power switch.',
    },
    {
      id: 'frame',
      num: '02',
      hash: '#frame',
      short: zh ? '机身舵机' : 'Frame',
      kicker: zh ? '结构装配 · 第 2 步 / 共 10 步' : 'BUILD · STEP 2 OF 10',
      title: zh ? '机身底板与 4 个髋关节舵机' : 'CHASSIS & HIP SERVOS',
      intro: zh
        ? '四足步态的对称性取决于底盘刚性与舵机中位精度。先把 8 颗 M2 铜柱和 4 个髋关节 MG90S 舵机固定在底板上。'
        : 'Symmetrical trotting starts with a rigid frame and centered hip servos. Mount the M2 standoffs and four hip MG90S servos onto the bottom deck.',
      need: ['chassis', 'servos_hip'],
      tasks: zh
        ? [
            '将 8 颗 M2 × 18 mm 黄铜六角铜柱拧紧在机身底板的四角与中腰孔位上，用于支撑上层主控与电池盒。',
            '把 4 个髋关节 MG90S 舵机分别卡入底板四个角落的矩形安装槽，注意舵机输出轴朝外、线缆朝向机身中心。',
            '用 M2 × 6 mm 自攻螺丝锁紧舵机耳片。暂时不要拧上大腿摆臂，待第 9 步中位校准后再套入。',
          ]
        : [
            'Screw 8× M2 × 18 mm brass standoffs into the bottom chassis deck.',
            'Seat all 4 hip MG90S servos into the corner cutouts with output shafts facing outward and cables routed inward.',
            'Fasten the servo ears with M2 screws. Leave the leg horns off until 90° centering.',
          ],
      note: zh
        ? '装配技巧：4 个髋关节舵机线（棕-红-橙）先统一从底板中央椭圆孔穿到上表面，走线会非常整洁。'
        : 'Tip: Route all 4 hip servo leads up through the center slot so they reach the PCA9685 cleanly.',
    },
    {
      id: 'legs',
      num: '03',
      hash: '#legs',
      short: zh ? '四足连杆' : 'Legs',
      kicker: zh ? '结构装配 · 第 3 步 / 共 10 步' : 'BUILD · STEP 3 OF 10',
      title: zh ? '安装大腿、膝关节与脚垫' : 'THIGHS, KNEES & PAWS',
      intro: zh
        ? '每条腿由 42 mm 大腿连杆、膝关节 MG90S 舵机和 46 mm 小腿连杆组成，构成经典的 2-DOF 平面逆运动学机构。'
        : 'Each leg combines a 42 mm thigh link, a knee MG90S servo, and a 46 mm shin link for 2-DOF planar inverse kinematics.',
      need: ['legs'],
      tasks: zh
        ? [
            '将 4 个膝关节 MG90S 舵机装入大腿连杆末端的舵机座中，输出轴朝外侧，并用螺丝固定。',
            '把小腿连杆与十字舵机摆臂扣合，套入膝关节舵机花键，确保小腿向后弯曲（肘式向后结构），拧紧中心固定螺丝。',
            '在 4 只小腿末端套上黑色硅胶防滑脚垫，最后将大腿连杆按 90° 中位角度轻扣到髋关节舵机轴上。',
          ]
        : [
            'Mount the 4 knee MG90S servos into the thigh brackets with shafts facing outward.',
            'Attach the 46 mm shin links to the knee horns so all four knees bend backward uniformly.',
            'Press silicone paw pads onto the feet and fit the thigh links onto the hip shafts.',
          ],
      note: zh
        ? '运动学提示：4 条腿均采用“膝盖向后弯”的构型，这样站立和小跑时重心更稳，不容易向前磕绊。'
        : 'Kinematics note: Bending all knees backward keeps the center of mass stable during trotting.',
    },
    {
      id: 'driver',
      num: '04',
      hash: '#driver',
      short: zh ? '舵机驱动' : 'Driver',
      kicker: zh ? '核心电路 · 第 4 步 / 共 10 步' : 'ELECTRONICS · STEP 4 OF 10',
      title: zh ? '安装 PCA9685 舵机驱动板' : 'FIT THE PCA9685 DRIVER',
      intro: zh
        ? 'MCU 的 GPIO 引脚只能输出约 20 mA 电流，而 8 个 MG90S 舵机同时动作时峰值电流可达 3–4 A！PCA9685 通过 I2C 生成 16 路独立 50 Hz PWM 信号，并由 V+ 端子单独给舵机供电。'
        : 'An MCU pin can only source ~20 mA, while 8 MG90S servos can draw 3–4 A peak. The PCA9685 drives all 8 channels over I2C with a dedicated 5 V rail.',
      need: ['driver'],
      tasks: zh
        ? [
            '用双面泡棉胶或 M2 尼龙柱将 PCA9685 驱动板固定在机身中前部平台，绿色 V+/GND 电源端子朝向机身右侧以便接降压模块。',
            '按顺序将 8 个舵机 3P 插头插入排针（棕色 GND 朝外黑边，橙色 PWM 朝内黄边）：CH0/CH1 左前髋膝，CH2/CH3 右前，CH4/CH5 左后，CH6/CH7 右后。',
          ]
        : [
            'Mount the PCA9685 on the front-center deck with its green V+ screw terminal facing right.',
            'Plug the 8 servo 3-pin leads into CH0–CH7 (brown GND to black row, orange PWM to yellow row): FL(0,1), FR(2,3), RL(4,5), RR(6,7).',
          ],
      note: zh
        ? '极性警告：插舵机排针时务必核对 棕(GND)-红(V+)-橙(PWM) 三色顺序，插反会导致舵机发烫甚至烧毁。'
        : 'Polarity check: Always verify Brown(GND) – Red(V+) – Orange(PWM) before powering on.',
    },
    {
      id: 'controller',
      num: '05',
      hash: '#controller',
      short: zh ? (isStm ? 'STM32' : 'ESP32') : isStm ? 'STM32' : 'ESP32',
      kicker: zh ? '核心电路 · 第 5 步 / 共 10 步' : 'ELECTRONICS · STEP 5 OF 10',
      title: isStm
        ? zh
          ? '安装 STM32F103 核心板'
          : 'MOUNT THE STM32F103'
        : zh
        ? '安装 ESP32 DEVKIT 主控板'
        : 'MOUNT THE ESP32 DEVKIT',
      intro: isStm
        ? zh
          ? 'STM32F103C8T6（经典 Blue Pill）拥有 72 MHz Cortex-M3 内核与硬件 I2C1，运行 8 路逆运动学解算游刃有余。'
          : 'The STM32F103C8T6 Blue Pill runs a 72 MHz Cortex-M3 core with hardware I2C1 for crisp, jitter-free gait loops.'
        : zh
        ? 'ESP32 DevKit V1 自带 Wi-Fi 与蓝牙双模无线能力，可直接在手机或本网页中实时远程控制曼波机械狗。'
        : 'The ESP32 DevKit V1 adds built-in Wi-Fi and BLE so you can stream telemetry and control the pet wirelessly.',
      need: ['controller'],
      tasks: isStm
        ? zh
          ? [
              '将 STM32F103C8T6 核心板焊好排针后插入机身中部的扩展排母座，Micro-USB 口与 SWD 烧录排针朝向机身尾部方便插拔。',
              '确认板载 BOOT0 与 BOOT1 跳线帽均置于 0 档（正常从 Flash 运行模式），ST-Link V2 的 SWDIO/SWCLK/GND 引脚预留朝外。',
            ]
          : [
              'Seat the STM32F103C8T6 Blue Pill into the center headers with the USB/SWD end facing the tail.',
              'Verify BOOT0 and BOOT1 jumpers are set to 0 (normal Flash boot) and keep SWD pins accessible for ST-Link.',
            ]
        : zh
        ? [
            '将 ESP32 DevKit V1 稳固插入机身中部的扩展底板排母中，Type-C/Micro-USB 接口朝向机身尾部。',
            '注意 ESP32 引脚为 3.3 V 逻辑电平，检查底板上的 5V→3.3V 稳压开关与排针标签是否对齐。',
            '预留 GPIO21(SDA)、GPIO22(SCL) 与板载天线的净空区域，避免金属铜柱遮挡 Wi-Fi 信号。',
          ]
        : [
            'Press the ESP32 DevKit V1 into the center expansion socket with the USB port facing the rear.',
            'Verify 3.3 V logic alignment and keep the PCB antenna clear of metal standoffs.',
            'Confirm GPIO21 (SDA) and GPIO22 (SCL) header pins are unobstructed.',
          ],
      note: zh
        ? '提示：可在页面右上角随时切换 STM32 / ESP32 主控板，3D 模型与引脚图会同步更新。'
        : 'Tip: Toggle STM32 / ESP32 in the top bar anytime to update the 3D board, pin map, and firmware.',
    },
    {
      id: 'face',
      num: '06',
      hash: '#face',
      short: zh ? '萌宠头部' : 'Face',
      kicker: zh ? '交互模块 · 第 6 步 / 共 10 步' : 'INTERACTION · STEP 6 OF 10',
      title: zh ? '装配 OLED 表情屏与交互传感器' : 'OLED FACE & SENSORS',
      intro: zh
        ? '机械狗的“灵魂”来自会眨眼的 OLED 表情屏、能测距的超声波鼻头、以及头顶支持“摸头杀”的电容触摸开关。'
        : 'Bring the pet to life with a 0.96" OLED expression screen, an ultrasonic nose sensor, a head-pat touch pad, collar LED, and buzzer.',
      need: ['oled', 'ultrasonic', 'touch', 'audio_led'],
      tasks: zh
        ? [
            '将 0.96 寸 SSD1306 OLED 屏幕嵌入萌宠耳廓前脸支架中，屏幕排针朝下穿过底板前孔。',
            '把 HC-SR04 超声波模块卡在 OLED 下方的鼻头开孔处，两个金属探头朝正前方。',
            '用泡棉胶将 TTP223 触摸传感器贴在头顶外壳内侧（触摸面朝上），实现隔壳“摸头杀”感应。',
            '在机身右侧预留位固定有源蜂鸣器，并将带 220 Ω 限流电阻的红色项圈 LED 固定在颈部左侧。',
          ]
        : [
            'Snap the 0.96" SSD1306 OLED into the dog-ear front faceplate with pins pointing down.',
            'Mount the HC-SR04 ultrasonic sensor right below the OLED facing straight ahead.',
            'Stick the TTP223 touch pad inside the top head shell for head-pat detection.',
            'Mount the active buzzer and the red collar LED (with 220 Ω resistor) on the sides.',
          ],
      note: zh
        ? '总线复用：OLED (0x3C) 与 PCA9685 (0x40) 的 I2C 地址不冲突，可直接并联在同一组 SCL / SDA 引脚上！'
        : 'Bus sharing: OLED (0x3C) and PCA9685 (0x40) have distinct addresses and share the same I2C bus.',
    },
    {
      id: 'power',
      num: '07',
      hash: '#power',
      short: zh ? '供电系统' : 'Power',
      kicker: zh ? '供电系统 · 第 7 步 / 共 10 步' : 'POWER · STEP 7 OF 10',
      title: zh ? '安装电池盒、5V 降压与电源开关' : 'BATTERY, 5V BUCK & SWITCH',
      intro: zh
        ? '舵机绝不能直接从电脑 USB 或主控板 5V 引脚取电。使用 2S 18650 电池组经 5V 3A DC-DC 降压后，单独向 PCA9685 的 V+ 端子与主控供电。'
        : 'Never power 8 servos from a USB port. A 2S 18650 pack through a 5 V 3 A buck converter feeds the PCA9685 V+ rail and MCU cleanly.',
      need: ['power'],
      tasks: zh
        ? [
            '用两颗 M2 螺丝将 2 节 18650 电池盒固定在机身尾部，暂时不要装入电池。',
            '把船型拨动开关卡入底板右后方槽位，串联接入电池正极（红线）与 5V 降压模块 IN+ 之间。',
            '将 5V 降压模块固定在电池盒前方，使用万用表确认空载输出严格为 5.0 V 后，再将 OUT+ / OUT- 接入 PCA9685 的绿色 V+ / GND 端子。',
            '从同一 5V 稳压输出引出一对线接到主控板的 5V(VIN) 与 GND，确保全车共地（Common Ground）。',
          ]
        : [
            'Screw the 2-cell 18650 holder onto the rear deck (leave cells out while wiring).',
            'Wire the slide switch in series between Battery + and the 5V buck converter IN+.',
            'Verify the buck output reads 5.0 V with a multimeter, then connect OUT+/OUT- to PCA9685 V+/GND.',
            'Tap 5V/GND from the buck output to the MCU 5V/VIN pin so the entire robot shares a common ground.',
          ],
      note: zh
        ? '共地原则：舵机电源地与主控芯片地必须连在一起，否则 PWM 信号没有参考电平，舵机会乱抖！'
        : 'Common ground: The servo rail GND and MCU GND must be tied together or servos will jitter.',
    },
    {
      id: 'wiring',
      num: '08',
      hash: '#wiring',
      short: zh ? '电气接线' : 'Wiring',
      kicker: zh ? '电气接线 · 第 8 步 / 共 10 步' : 'WIRING · STEP 8 OF 10',
      title: zh ? '全车引脚映射与排线' : 'WIRE IT UP',
      intro: zh
        ? '所有模块共地并共用主控 I2C 总线。按照下方映射表逐一插接杜邦线，鼠标悬停任意一行即可在左侧 3D 模型中单独高亮对应线束。'
        : 'Every module shares a common ground and I2C bus. Hover any pin-map row below to spotlight that exact wire bundle on the 3D model.',
      pins: isStm
        ? [
            { id: 'wire_i2c_driver', label: zh ? 'PCA9685 舵机驱动 (SCL / SDA)' : 'PCA9685 I2C (SCL / SDA)', pin: 'PB6 / PB7' },
            { id: 'wire_i2c_oled', label: zh ? '0.96" OLED 表情屏 (与 I2C1 并联)' : '0.96" OLED Face (Shared I2C1)', pin: 'PB6 / PB7' },
            { id: 'wire_us', label: zh ? 'HC-SR04 超声波 (Trig / Echo)' : 'HC-SR04 Ultrasonic (Trig / Echo)', pin: 'PA8 / PA9' },
            { id: 'wire_touch', label: zh ? 'TTP223 头顶触摸 (摸头杀信号)' : 'TTP223 Head Touch (Active High)', pin: 'PA4' },
            { id: 'wire_buzzer', label: zh ? '有源蜂鸣器 (提示音 / 警报)' : 'Active Buzzer (Chime / Alert)', pin: 'PB0' },
            { id: 'wire_led', label: zh ? '项圈状态 LED (串 220Ω 电阻)' : 'Collar LED (+220 Ω resistor)', pin: 'PC13' },
            { id: 'wire_power', label: zh ? '5V 降压供电 (PCA9685 V+ & 主控 5V)' : '5V Buck Rail (V+ & MCU 5V)', pin: '5V / GND' },
          ]
        : [
            { id: 'wire_i2c_driver', label: zh ? 'PCA9685 舵机驱动 (SCL / SDA)' : 'PCA9685 I2C (SCL / SDA)', pin: 'IO22 / IO21' },
            { id: 'wire_i2c_oled', label: zh ? '0.96" OLED 表情屏 (与 I2C 并联)' : '0.96" OLED Face (Shared I2C)', pin: 'IO22 / IO21' },
            { id: 'wire_us', label: zh ? 'HC-SR04 超声波 (Trig / Echo)' : 'HC-SR04 Ultrasonic (Trig / Echo)', pin: 'IO18 / IO19' },
            { id: 'wire_touch', label: zh ? 'TTP223 头顶触摸 (摸头杀信号)' : 'TTP223 Head Touch (Active High)', pin: 'IO4' },
            { id: 'wire_buzzer', label: zh ? '有源蜂鸣器 (提示音 / 警报)' : 'Active Buzzer (Chime / Alert)', pin: 'IO25' },
            { id: 'wire_led', label: zh ? '项圈状态 LED (串 220Ω 电阻)' : 'Collar LED (+220 Ω resistor)', pin: 'IO2' },
            { id: 'wire_power', label: zh ? '5V 降压供电 (PCA9685 V+ & VIN)' : '5V Buck Rail (V+ & VIN)', pin: '5V / GND' },
          ],
      note: zh
        ? '提示：点击工作台右上角的 ▶ 播放按钮，可逐束循环演示所有排线的 3D 走线路径。'
        : 'Tip: Press Play on the workbench toolbar to cycle through every wire bundle in 3D.',
    },
    {
      id: 'code',
      num: '09',
      hash: '#code',
      short: zh ? '烧录代码' : 'Code',
      kicker: zh ? '固件编程 · 第 9 步 / 共 10 步' : 'PROGRAM · STEP 9 OF 10',
      title: zh ? '烧录中位校准与曼波主程序' : 'UPLOAD THE FIRMWARE',
      intro: zh
        ? '提供两份固件：先烧录「1 · 舵机中位校准」让 8 个舵机归中至 90° 并装好大腿摆臂，再烧录「2 · 曼波步态与互动主程序」开启小跑、避障与摸头互动。'
        : 'Two sketches: flash the Servo Centering utility first to lock all 8 servos at 90°, then flash the main Manbo Gait & Pet Interaction firmware.',
      tasks: zh
        ? [
            isStm
              ? '使用 ST-Link V2 连接 STM32 SWD 接口（SWDIO / SWCLK / GND），在 STM32CubeIDE 或 Arduino_STM32 中选择 STM32F103C8。'
              : '使用 USB 线连接 ESP32，在 Arduino IDE 中选择 ESP32 Dev Module，安装 Adafruit PWM Servo Driver 与 SSD1306 库。',
            '先上传「1 · 舵机中位校准」程序并打开电源，此时 8 个舵机会锁定在 90°，将四条腿按垂直向下姿势套入花键并拧紧螺丝。',
            '上传「2 · 曼波步态与互动主程序」，拔掉数据线放在桌面，打开总开关即可看到 OLED 眨眼与自主巡航。',
            '若某个舵机转动方向相反，可在固件的 SERVO_DIR[] 数组中将对应通道的 +1 改为 -1。',
          ]
        : [
            isStm
              ? 'Connect ST-Link V2 to the STM32 SWD header and select STM32F103C8.'
              : 'Plug in ESP32 over USB, select ESP32 Dev Module, and install Adafruit_PWMServoDriver + SSD1306.',
            'Upload Sketch 1 (Servo Centering), power on, and lock all 4 legs vertically at 90°.',
            'Upload Sketch 2 (Manbo Main), unplug USB, place on desk, and flip the switch.',
            'If any joint swings backward, flip its sign in SERVO_DIR[].',
          ],
      sketches: isStm
        ? [
            {
              tab: zh ? '1 · 舵机中位校准' : '1 · Servo center',
              filename: 'manbo_stm32_center.c',
              code: `// STM32F103C8T6 + PCA9685 · 8-DOF 90° Centering Utility
#include "stm32f1xx_hal.h"
#include "pca9685.h"

extern I2C_HandleTypeDef hi2c1; // PB6=SCL, PB7=SDA

int main(void) {
  HAL_Init();
  SystemClock_Config();
  MX_I2C1_Init();

  PCA9685_Init(&hi2c1, 0x40, 50); // 50 Hz servo PWM
  for (uint8_t ch = 0; ch < 8; ch++) {
    PCA9685_SetAngle(ch, 90.0f);  // Lock all 8 servos at 90 deg
  }

  while (1) {
    HAL_GPIO_TogglePin(GPIOC, GPIO_PIN_13); // Heartbeat LED
    HAL_Delay(500);
  }
}`,
            },
            {
              tab: zh ? '2 · 曼波步态主程序' : '2 · Manbo main',
              filename: 'manbo_stm32_pet.c',
              code: `// STM32F103C8T6 · Manbo Quadruped Pet (IK + OLED + Ultrasonic + Touch)
#include "manbo_ik.h"
#include "ssd1306.h"

#define STOP_CM 24.0f
const int8_t SERVO_DIR[8] = { 1, -1, -1, 1, 1, -1, -1, 1 };

void loop_step(void) {
  if (HAL_GPIO_ReadPin(GPIOA, GPIO_PIN_4) == GPIO_PIN_SET) {
    OLED_ShowFace(FACE_HEART);     // Head-pat detected!
    Buzzer_Chirp(2);
    Run_Mambo_Dance(1800);
    return;
  }
  float d = HCSR04_ReadCm();       // PA8 Trig, PA9 Echo
  if (d >= STOP_CM) {
    HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_RESET);
    Gait_TrotStep(70);             // Diagonal trot forward
  } else {
    HAL_GPIO_WritePin(GPIOC, GPIO_PIN_13, GPIO_PIN_SET);
    OLED_ShowFace(FACE_ALERT);
    Buzzer_Beep(120);
    Scan_And_Turn();               // Pick clearer side
  }
}`,
            },
          ]
        : [
            {
              tab: zh ? '1 · 舵机中位校准' : '1 · Servo center',
              filename: 'manbo_esp32_center.ino',
              code: `// ESP32 DevKit V1 + PCA9685 · 8-DOF 90° Centering Utility
#include <Wire.h>
#include <Adafruit_PWMServoDriver.h>

Adafruit_PWMServoDriver pwm(0x40);
#define SERVO_MID 307  // ~1500 us @ 50 Hz

void setup() {
  Wire.begin(21, 22);  // SDA=21, SCL=22
  pwm.begin();
  pwm.setPWMFreq(50);
  for (uint8_t ch = 0; ch < 8; ch++) {
    pwm.setPWM(ch, 0, SERVO_MID); // Lock all 8 servos at 90 deg
  }
}

void loop() {
  delay(200);
}`,
            },
            {
              tab: zh ? '2 · 曼波步态主程序' : '2 · Manbo main',
              filename: 'manbo_esp32_pet.ino',
              code: `// ESP32 · Manbo Quadruped Pet (WebSocket + IK + OLED + Ultrasonic)
#include <Wire.h>
#include <WiFi.h>
#include <Adafruit_PWMServoDriver.h>
#include <Adafruit_SSD1306.h>

const int TRIG_PIN = 18, ECHO_PIN = 19;
const int TOUCH_PIN = 4, BUZZER_PIN = 25, LED_PIN = 2;
const float STOP_CM = 24.0;

void loop() {
  if (digitalRead(TOUCH_PIN) == HIGH) {
    showFace("MAMBO");
    chirpBuzzer();
    runMamboDance();
    return;
  }
  float d = readUltrasonicCm(TRIG_PIN, ECHO_PIN);
  if (d >= STOP_CM) {
    digitalWrite(LED_PIN, LOW);
    trotStep(70);
  } else {
    digitalWrite(LED_PIN, HIGH);
    showFace("ALERT");
    beep(100);
    scanAndTurn();
  }
}`,
            },
          ],
      troubleshoot: zh
        ? [
            { q: '舵机通电瞬间抖动或重启', a: '5V 供电电流不足或未共地，检查 18650 电量及 5V 降压模块输出是否稳定。' },
            { q: 'OLED 与 PCA9685 都不工作', a: '检查 I2C 引脚（STM32 PB6/PB7，ESP32 IO22/IO21）是否接反，确认已接上拉电阻或模块自带上拉。' },
            { q: '机械狗小跑时原地打转', a: '某一侧髋关节舵机方向相反，修改代码中的 SERVO_DIR[] 对应符号位。' },
            { q: '超声波一直显示 0 cm', a: 'Trig 与 Echo 引脚接反，或 HC-SR04 供电低于 4.8 V。' },
          ]
        : [
            { q: 'Servos jitter or MCU resets', a: 'Insufficient 5V current or missing common ground between buck rail and MCU.' },
            { q: 'Both OLED and PCA9685 fail', a: 'Verify SCL/SDA pins (STM32 PB6/PB7, ESP32 IO22/IO21) are not swapped.' },
            { q: 'Dog spins in place instead of trotting', a: 'One side hip servo is inverted; flip its sign in SERVO_DIR[].' },
            { q: 'Ultrasonic reads 0 cm', a: 'Swap Trig/Echo pins or verify HC-SR04 receives 5 V.' },
          ],
    },
    {
      id: 'drive',
      num: '10',
      hash: '#drive',
      short: zh ? '3D 仿真' : 'Drive',
      kicker: zh ? '3D 仿真 · 第 10 步 / 共 10 步' : 'SIMULATE · STEP 10 OF 10',
      title: zh ? '桌面漫游与曼波互动' : 'PLAY & SIMULATE',
      intro: zh
        ? '在 3D 桌面竞技场中实时测试逆运动学步态！用 WASD / 方向键遥控小跑，点击「曼波舞」或「摸头杀」触发专属表情与动作，或切换「自动」模式体验自主避障决策。'
        : 'Test real-time 8-DOF inverse kinematics in the 3D arena! Drive with WASD, trigger Manbo dance or Head Pat, or switch to Auto for live obstacle avoidance.',
    },
  ];
}

export const FLOW_NODES = [
  {
    id: 'measure',
    labelZh: '超声波测距',
    labelEn: 'Measure distance',
    type: 'start',
    x: 40,
    y: 78,
    descZh: '向 HC-SR04 Trig 发送 10 µs 脉冲并计算前方障碍物距离 d (cm)。',
    descEn: 'Send a 10 µs pulse to HC-SR04 Trig and compute front distance d (cm).',
    lines: 'lines 12–15',
    code: `float d = HCSR04_ReadCm();\nif (d < 2.0f) d = 200.0f; // timeout`,
  },
  {
    id: 'way_clear',
    labelZh: '前方畅通?',
    labelEn: 'Way clear?',
    type: 'decision',
    x: 175,
    y: 78,
    descZh: '判断前方距离是否大于安全阈值 24 cm，且未处于卡死状态。',
    descEn: 'Clear means no obstacle closer than 24 cm (STOP_CM) and not stuck.',
    lines: 'lines 16–20',
    code: `if (d >= STOP_CM && !stuck) {\n  LED_Off();\n  Gait_TrotStep(70);\n}`,
  },
  {
    id: 'drive_on',
    labelZh: '对角小跑前进',
    labelEn: 'Trot forward',
    type: 'action',
    x: 175,
    y: 16,
    descZh: '保持笑脸表情，以对角步态 (FL+RR / FR+RL) 向前小跑并循环测距。',
    descEn: 'Keep happy OLED face and trot forward using diagonal leg pairs.',
    lines: 'lines 17–19',
    code: `OLED_ShowFace(FACE_HAPPY);\nGait_TrotStep(speedPct);`,
  },
  {
    id: 'stop_beep',
    labelZh: '急停·亮灯·嘀',
    labelEn: 'Stop · LED · Beep',
    type: 'action',
    x: 310,
    y: 78,
    descZh: '检测到近距障碍物，立即停止步态，点亮项圈红灯，切换惊讶表情并鸣笛。',
    descEn: 'Obstacle detected: halt trot, turn on collar LED, show alert eyes, and beep.',
    lines: 'lines 22–25',
    code: `Gait_Stop();\nLED_On();\nOLED_ShowFace(FACE_ALERT);\nBuzzer_Beep(120);`,
  },
  {
    id: 'stuck_check',
    labelZh: '卡住了?',
    labelEn: 'Stuck?',
    type: 'decision',
    x: 440,
    y: 78,
    descZh: '若连续 45 帧距离无变化，判定机械狗顶在障碍物上，先倒退脱困。',
    descEn: 'If distance stops changing for 45 frames, back off before scanning.',
    lines: 'lines 27–30',
    code: `if (stuckFrames >= 45) {\n  Gait_BackOff(650);\n}`,
  },
  {
    id: 'back_off',
    labelZh: '后退脱困',
    labelEn: 'Back off',
    type: 'action',
    x: 440,
    y: 146,
    descZh: '倒退一小段距离，为狗头左右扫视留出安全空间。',
    descEn: 'Trot backward briefly to create clearance for scanning.',
    lines: 'lines 28–29',
    code: `Gait_TrotBack(650);`,
  },
  {
    id: 'look_around',
    labelZh: '右看再左看',
    labelEn: 'Look right, left',
    type: 'action',
    x: 575,
    y: 78,
    descZh: '转动头部/上身分别向右侧 (-45°) 和左侧 (+45°) 扫描空旷距离。',
    descEn: 'Sweep head yaw -45° right then +45° left to measure side clearance.',
    lines: 'lines 32–36',
    code: `float rightCm = Scan_Angle(-45);\nfloat leftCm  = Scan_Angle(+45);`,
  },
  {
    id: 'room_to_turn',
    labelZh: '够宽转向?',
    labelEn: 'Room to turn?',
    type: 'decision',
    x: 710,
    y: 78,
    descZh: '左右两侧至少有一侧大于 22 cm 才适合原地转向，否则先继续倒车。',
    descEn: 'Needs at least 22 cm on either side; otherwise back up again.',
    lines: 'lines 38–41',
    code: `if (fmax(leftCm, rightCm) < 22.0f) {\n  Gait_TrotBack(500);\n}`,
  },
  {
    id: 'back_again',
    labelZh: '再后退扫视',
    labelEn: 'Back up again',
    type: 'action',
    x: 710,
    y: 146,
    descZh: '两侧空间均不足 22 cm，倒退后重新扫描。',
    descEn: 'Both sides too tight; back up and re-scan.',
    lines: 'lines 39–40',
    code: `Gait_TrotBack(500);`,
  },
  {
    id: 'pick_clear_side',
    labelZh: '转向更宽侧',
    labelEn: 'Turn clearer side',
    type: 'action',
    x: 845,
    y: 78,
    descZh: '比较 leftCm 与 rightCm，朝空间更大的一侧原地差速转向后恢复巡航。',
    descEn: 'Compare leftCm vs rightCm and pivot toward the wider opening.',
    lines: 'lines 42–46',
    code: `int dir = (leftCm >= rightCm) ? +1 : -1;\nGait_Turn(dir, 650);`,
  },
];
