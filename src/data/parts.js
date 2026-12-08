export function getStepThumbnailSvg(stepId, board = 'stm32') {
  const icons = {
    parts: `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="3" y="6" width="30" height="24" rx="3" fill="#317660"/><path d="M9 12h18M9 18h18M9 24h18" stroke="#9ad4bf" stroke-width="1.2"/><rect x="7" y="10" width="7" height="5" rx="1" fill="#f6c047"/><rect x="17" y="10" width="9" height="5" rx="1" fill="#1e3a5c"/><circle cx="22" cy="22" r="3" fill="#e5e7eb"/></svg>`,
    frame: `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="6" y="12" width="24" height="12" rx="3" fill="#f4efe0" stroke="#1e3a5c" stroke-width="1.5"/><rect x="5" y="14" width="26" height="2.5" rx="1" fill="#f6c047"/><rect x="9" y="8" width="4" height="5" rx="1" fill="#184378"/><rect x="23" y="8" width="4" height="5" rx="1" fill="#184378"/></svg>`,
    legs: `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M12 7l7 10-5 11" fill="none" stroke="#1e3a5c" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7l7 10" fill="none" stroke="#f6c047" stroke-width="2" stroke-linecap="round"/><circle cx="19" cy="17" r="2.5" fill="#d4a644"/><rect x="11" y="27" width="6" height="3" rx="1.5" fill="#1b1e24"/></svg>`,
    driver: `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="4" y="9" width="28" height="18" rx="2.5" fill="#143c70"/><rect x="6" y="13" width="4" height="10" rx="1" fill="#1f9a78"/><rect x="13" y="11" width="16" height="4" rx="0.8" fill="#f6c047"/><rect x="13" y="16" width="16" height="4" rx="0.8" fill="#c93b3b"/><rect x="13" y="21" width="16" height="4" rx="0.8" fill="#1b1e24"/></svg>`,
    controller:
      board === 'stm32'
        ? `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="4" y="10" width="28" height="16" rx="2" fill="#14509e"/><rect x="14" y="14" width="8" height="8" rx="1" fill="#20252f" transform="rotate(45 18 18)"/><rect x="3" y="15" width="4" height="6" rx="1" fill="#d5dbe3"/><path d="M7 11h22M7 25h22" stroke="#e8be54" stroke-width="2" stroke-dasharray="2 2"/></svg>`
        : `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="4" y="9" width="28" height="18" rx="2" fill="#1d232f"/><rect x="16" y="12" width="11" height="12" rx="1.5" fill="#c8d0dc"/><path d="M7 13v10h3v-7h3v7" fill="none" stroke="#e8be54" stroke-width="1.5"/><path d="M7 10h22M7 26h22" stroke="#e8be54" stroke-width="2" stroke-dasharray="2 2"/></svg>`,
    face: `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M9 11l3-6 4 5h4l4-5 3 6v14a3 3 0 0 1-3 3H12a3 3 0 0 1-3-3z" fill="#f4efe0" stroke="#1e3a5c" stroke-width="1.5"/><rect x="11" y="13" width="14" height="9" rx="1.5" fill="#09111e"/><path d="M13 17.5a2 2 0 0 1 3 0M20 17.5a2 2 0 0 1 3 0" stroke="#7ef9ff" stroke-width="1.6" stroke-linecap="round"/></svg>`,
    power: `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="6" y="9" width="24" height="18" rx="3" fill="#20252f"/><rect x="8" y="11" width="20" height="6" rx="3" fill="#2563d4"/><rect x="8" y="19" width="20" height="6" rx="3" fill="#2563d4"/><rect x="27" y="12.5" width="2" height="3" fill="#d5dbe3"/><rect x="27" y="20.5" width="2" height="3" fill="#d5dbe3"/></svg>`,
    wiring: `<svg viewBox="0 0 36 36" width="28" height="28"><path d="M6 12c8 0 8 12 24 12" fill="none" stroke="#e63946" stroke-width="2.5" stroke-linecap="round"/><path d="M6 18c8 0 8-6 24-6" fill="none" stroke="#3a86ff" stroke-width="2.5" stroke-linecap="round"/><path d="M6 24c8 0 8 0 24-4" fill="none" stroke="#f6c047" stroke-width="2.5" stroke-linecap="round"/></svg>`,
    code: `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="4" y="7" width="28" height="22" rx="3" fill="#13203a"/><path d="M13 14l-4 4 4 4M23 14l4 4-4 4M19 13l-2 10" fill="none" stroke="#6ee7b7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
    drive: `<svg viewBox="0 0 36 36" width="28" height="28"><rect x="8" y="13" width="20" height="10" rx="4" fill="#f4efe0" stroke="#1e3a5c" stroke-width="1.5"/><rect x="12" y="12" width="12" height="3" rx="1.5" fill="#f6c047"/><path d="M12 23l-2 6M24 23l2 6M14 13l-1-5 4 3M22 13l1-5-4 3" stroke="#1e3a5c" stroke-width="2.2" stroke-linecap="round"/></svg>`,
  };
  return icons[stepId] || icons.parts;
}

// 11 BOM parts with specs (board-aware STM32 / ESP32) and step-fitting metadata.

export function getParts(board = 'stm32', lang = 'zh') {
  const zh = lang === 'zh';
  return [
    {
      id: 'chassis',
      qty: '1×',
      step: 2,
      category: zh ? '结构件' : 'STRUCTURE',
      name: zh ? '碳纤/亚克力机身底板 + 铜柱螺母包' : 'Chassis deck + M2 brass standoffs & screws',
      matLabel: zh ? '机身底板与铜柱' : 'Chassis & standoffs',
      desc: zh
        ? '轻量化 2 mm 机身主框架与四向髋关节舵机安装槽，预留主控、PCA9685 与电池仓孔位。'
        : 'Lightweight 2 mm main frame with 4 hip servo slots and mounting holes for MCU, PCA9685, and battery.',
      specs: [
        { k: zh ? '尺寸' : 'DIMENSIONS', v: '142 × 86 × 2 mm' },
        { k: zh ? '材质' : 'MATERIAL', v: zh ? '3D 打印 PLA+ / 2mm 亚克力' : '3D-printed PLA+ / 2 mm acrylic' },
        { k: zh ? '铜柱规格' : 'STANDOFFS', v: '8× M2 × 18 mm' },
      ],
    },
    {
      id: 'servos_hip',
      qty: '4×',
      step: 2,
      category: zh ? '执行器' : 'ACTUATORS',
      name: zh ? 'MG90S 金属齿 9g 舵机（髋关节 ×4）' : 'MG90S metal-gear 9g servos (4× hip)',
      matLabel: zh ? '4× 髋关节舵机' : '4× hip MG90S',
      desc: zh
        ? '负责四条腿前后摆动的高扭矩金属齿舵机，装机前必须先烧录中位校准程序归零至 90°。'
        : 'Metal-gear 9g servos driving fore-aft hip swing. Must be centered to 90° before fitting horns.',
      specs: [
        { k: zh ? '工作电压' : 'VOLTAGE', v: '4.8 – 6.0 V' },
        { k: zh ? '堵转扭矩' : 'TORQUE', v: '2.2 kg·cm (6V)' },
        { k: zh ? '峰值电流' : 'STALL CURRENT', v: '500 – 700 mA / 个' },
      ],
    },
    {
      id: 'legs',
      qty: '4套',
      step: 3,
      category: zh ? '连杆机构' : 'LINKAGE',
      name: zh ? '四足大腿/小腿连杆 + 4× 膝关节舵机 + 硅胶脚垫' : '4× thigh/shin links + 4× knee servos + paw pads',
      matLabel: zh ? '4× 腿部连杆与膝舵机' : '4× leg links & knees',
      desc: zh
        ? '2-DOF 平面连杆腿（大腿 42 mm、小腿 46 mm），搭配防滑硅胶脚垫让小跑更稳不打滑。'
        : 'Planar 2-DOF legs (42 mm thigh, 46 mm shin) with silicone paw pads for crisp trotting traction.',
      specs: [
        { k: zh ? '连杆长度' : 'LINK LENGTHS', v: 'L1 = 42 mm · L2 = 46 mm' },
        { k: zh ? '最大步幅' : 'STRIDE', v: '±24 mm' },
        { k: zh ? '自由度' : 'DOF', v: '8-DOF (2 per leg)' },
      ],
    },
    {
      id: 'driver',
      qty: '1×',
      step: 4,
      category: zh ? '核心电路' : 'ELECTRONICS',
      name: zh ? 'PCA9685 16 路 12-bit I2C 舵机驱动板' : 'PCA9685 16-ch 12-bit I2C PWM servo driver',
      matLabel: 'PCA9685 驱动板',
      desc: zh
        ? '通过仅 2 根 I2C 线即可精确输出 16 路 50 Hz PWM，并通过独立 V+ 端子向 8 个舵机供电，避免烧毁主控。'
        : 'Generates 16 channels of 12-bit 50 Hz PWM over 2 I2C wires with a dedicated V+ power bus for 8 servos.',
      specs: [
        { k: zh ? 'I2C 地址' : 'I2C ADDRESS', v: '0x40 (default)' },
        { k: zh ? '逻辑电压' : 'LOGIC', v: '3.3 V / 5 V' },
        { k: zh ? '舵机供电 (V+)' : 'SERVO RAIL', v: '5.0 V · up to 5 A' },
        { k: zh ? '通道分配' : 'CHANNELS', v: 'CH0–CH7 (FL/FR/RL/RR)' },
      ],
    },
    {
      id: 'controller',
      qty: '1×',
      step: 5,
      category: zh ? '主控芯片' : 'CONTROLLER',
      name:
        board === 'stm32'
          ? zh
            ? 'STM32F103C8T6 核心板 (Blue Pill) + ST-Link'
            : 'STM32F103C8T6 Blue Pill + ST-Link V2'
          : zh
          ? 'ESP32 DevKit V1 (Wi-Fi/蓝牙双核主控)'
          : 'ESP32 DevKit V1 (Wi-Fi / BLE)',
      matLabel: board === 'stm32' ? 'STM32F103C8T6' : 'ESP32 DevKit V1',
      desc:
        board === 'stm32'
          ? zh
            ? 'ARM Cortex-M3 72 MHz 经典主控，硬件 I2C1 与定时中断稳定输出步态，适合嵌入式底层教学。'
            : '72 MHz ARM Cortex-M3 MCU with hardware I2C1 and timer interrupts for deterministic gait control.'
          : zh
          ? '双核 240 MHz Wi-Fi/BLE 主控，自带网页控制台与 WebSocket 遥控，无线撸狗零门槛。'
          : 'Dual-core 240 MHz Wi-Fi/BLE MCU enabling built-in WebSocket telemetry and wireless control.',
      specs:
        board === 'stm32'
          ? [
              { k: 'MCU', v: 'STM32F103C8T6 (72 MHz)' },
              { k: 'FLASH / RAM', v: '64 KB / 20 KB' },
              { k: 'I2C1', v: 'PB6 (SCL) · PB7 (SDA)' },
              { k: zh ? '烧录方式' : 'DEBUGGER', v: 'SWD via ST-Link V2' },
            ]
          : [
              { k: 'MCU', v: 'ESP-WROOM-32 (240 MHz)' },
              { k: 'WIRELESS', v: 'Wi-Fi 802.11 b/g/n + BLE' },
              { k: 'I2C', v: 'GPIO22 (SCL) · GPIO21 (SDA)' },
              { k: zh ? '烧录接口' : 'USB', v: 'CP2102 Micro-USB / Type-C' },
            ],
    },
    {
      id: 'oled',
      qty: '1×',
      step: 6,
      category: zh ? '交互屏幕' : 'DISPLAY',
      name: zh ? '0.96 寸 SSD1306 OLED 表情屏 + 萌宠耳廓面板' : '0.96" SSD1306 OLED face + dog-ear faceplate',
      matLabel: zh ? '0.96" OLED 表情屏' : '0.96" OLED face',
      desc: zh
        ? '128×64 高对比度 OLED 屏幕，与 PCA9685 共用同一条 I2C 总线，实时绘制眨眼、爱心、警觉与 Zzz 表情。'
        : '128×64 I2C OLED sharing the same bus as PCA9685 to render live blinking, heart eyes, alert, and sleep faces.',
      specs: [
        { k: zh ? '分辨率' : 'RESOLUTION', v: '128 × 64 px (SSD1306)' },
        { k: zh ? 'I2C 地址' : 'I2C ADDRESS', v: '0x3C' },
        { k: zh ? '供电' : 'SUPPLY', v: '3.3 V – 5 V' },
      ],
    },
    {
      id: 'ultrasonic',
      qty: '1×',
      step: 6,
      category: zh ? '环境感知' : 'SENSOR',
      name: zh ? 'HC-SR04 超声波测距模块（机械狗鼻头）' : 'HC-SR04 ultrasonic sensor (nose)',
      matLabel: zh ? 'HC-SR04 超声波' : 'HC-SR04 nose',
      desc: zh
        ? '安装在狗头前方的双探头测距传感器，自主避障模式下实时测量 2–400 cm 前方障碍物距离。'
        : 'Front-mounted ultrasonic rangefinder measuring 2–400 cm obstacles during autonomous exploration.',
      specs: [
        { k: zh ? '测距范围' : 'RANGE', v: '2 – 400 cm (±3 mm)' },
        { k: zh ? '接口' : 'PINS', v: 'VCC · TRIG · ECHO · GND' },
        { k: zh ? '触发脉宽' : 'TRIGGER', v: '10 µs TTL pulse' },
      ],
    },
    {
      id: 'touch',
      qty: '1×',
      step: 6,
      category: zh ? '人机交互' : 'INTERACTION',
      name: zh ? 'TTP223 电容触摸模块（头顶“摸头杀”）' : 'TTP223 capacitive touch sensor (head pat)',
      matLabel: zh ? 'TTP223 触摸传感器' : 'TTP223 head touch',
      desc: zh
        ? '藏在狗头顶壳下方，轻摸即可触发开心摇尾巴、跳曼波舞或发出“汪”声。'
        : 'Hidden beneath the top head shell; patting triggers happy tail wags, Mambo bounce, and a chime.',
      specs: [
        { k: zh ? '输出信号' : 'OUTPUT', v: 'Active HIGH (3.3 V)' },
        { k: zh ? '感应距离' : 'SENSE', v: '0 – 5 mm through PLA' },
      ],
    },
    {
      id: 'audio_led',
      qty: '1组',
      step: 6,
      category: zh ? '声光反馈' : 'FEEDBACK',
      name: zh ? '有源蜂鸣器 + 项圈状态 LED + 220Ω 电阻' : 'Active buzzer + collar LED + 220 Ω resistor',
      matLabel: zh ? '蜂鸣器与项圈 LED' : 'Buzzer & LED',
      desc: zh
        ? '蜂鸣器用于开机提示音、避障警报与摸头撒娇；红色项圈 LED 在检测到近距障碍时闪烁。'
        : 'Provides startup chimes, obstacle alerts, and pet chirps; collar LED lights up on obstacle alert.',
      specs: [
        { k: zh ? '蜂鸣器' : 'BUZZER', v: '5 V / 3.3 V Active' },
        { k: zh ? '限流电阻' : 'RESISTOR', v: '220 Ω (1/4 W)' },
      ],
    },
    {
      id: 'power',
      qty: '1套',
      step: 7,
      category: zh ? '电源管理' : 'POWER',
      name: zh ? '2S 18650 电池盒 + 5V 3A 降压模块 + 船型开关' : '2S 18650 holder + 5V 3A UBEC buck + switch',
      matLabel: zh ? '电池盒与 5V 降压' : 'Battery & 5V buck',
      desc: zh
        ? '两节 18650 串联提供 7.4 V，经 5V 3A DC-DC 降压稳压后为 8 个舵机和主控提供充沛电流。'
        : 'Two 18650 cells (7.4 V) regulated via a 5 V 3 A buck converter to cleanly power all 8 servos and MCU.',
      specs: [
        { k: zh ? '电池输入' : 'INPUT', v: '7.4 V (2S 18650 protected)' },
        { k: zh ? '稳压输出' : 'OUTPUT', v: '5.0 V · 3 A continuous' },
        { k: zh ? '安全保护' : 'SAFETY', v: zh ? '必须使用带保护板电芯' : 'Use protected cells only' },
      ],
    },
    {
      id: 'wires',
      qty: '1束',
      step: 8,
      category: zh ? '线材辅料' : 'WIRING',
      name: zh ? '杜邦线（母对母 15 cm ×20）+ 硅胶电源线' : '20× F–F jumper wires (15 cm) + power leads',
      matLabel: zh ? '杜邦线与电源线' : 'Jumper & power wires',
      desc: zh
        ? '用于连接主控、PCA9685、OLED 屏幕与传感器，建议用不同颜色区分 VCC、GND、SCL 和 SDA。'
        : 'Color-coded Dupont jumpers for I2C, ultrasonic, touch, buzzer, and LED signal routing.',
      specs: [
        { k: zh ? '规格' : 'GAUGE', v: '26 AWG Dupont + 20 AWG power' },
      ],
    },
  ];
}
