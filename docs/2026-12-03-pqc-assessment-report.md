# 2026 年 12 月后量子密码（PQC）紧急迁移事件综合评估报告

> **评估基准日期**：2026 年 12 月 3 日  
> **核心分析对象**：
> 1. 美国国家安全局（NSA）网络安全公告 **PP-26-4956（Ver 1.0, Dec 2026）**《*Immediate Actions to Push Toward Post-Quantum*》（7 页原文）
> 2. InfoQ / AI 前线微信文章《*突发！Anthropic、OpenAI 等八大科技巨头罕见联合声明，HTTPS、SSH 背后加密方法恐被破解*》
> 3. 关联英文一手资料：ONCD/NSA/CISA 联合声明、八大科技巨头联合声明、白宫行政令 **EO 14412**、**IETF RFC 10024**、Anthropic 11 月 30 日格密码论文与 **CIRG** 独立评估、Google Quantum AI / Oratomic 2026 年 3 月研究、Filippo Valsorda 与密码学界争论、WireGuard v2 声明及 Cloudflare/OpenSSH 2026 部署数据。

---

## 一、执行摘要（Executive Summary）

> **核心研判结论**：当前互联网现役公钥加密（RSA / ECC / TLS / SSH）**并未发生“立即可用的灾难性崩溃”**，但行业对后量子密码（PQC）迁移的紧迫性已发生**结构性拐点**——威胁模型正从单一的“远期量子硬件演进”，转变为**“量子资源门槛骤降 + 前沿 AI 辅助密码分析 + 先截获后解密（HNDL）+ 联邦合规硬红线逼近”的四重叠加**。

| 评估维度 | 风险评级 | 核心判断 |
| :--- | :---: | :--- |
| **即时在网破解风险（现役 RSA/ECC）** | **低–中** | 美政府（ONCD/NSA/CISA）明确声明前沿 AI 突破**不构成即时、广泛威胁**；网传“256 位 ECC 已被经典破解”属外围推断而非官方确认。 |
| **先截获、后解密（HNDL）风险** | **高** | 对保密周期 $\ge 5$ 年的敏感流量，若未启用 PQC 混合密钥协商，当前即处于实质性暴露窗口。 |
| **合规与供应链压力** | **高** | CNSA 2.0 新采购强制红线（2027-01-01）近在咫尺，EO 14412 为适用条款的联邦高价值资产及高影响系统设定 2030/2031 年迁移期限，大厂正将压力传导至全产业链。 |
| **密码债务与迁移复杂度** | **极高** | Web 边缘 TLS 迁移已较成熟（>70% 人类流量），但源站（~18%）、VPN、内部 PKI、固件签名与硬件信任根（Root of Trust）存在严重长尾瓶颈。 |

---

## 二、事件脉络与关键事实核查（2026 年时间线）

```mermaid
flowchart LR
    A["2026-03<br/>Google Quantum AI & Oratomic<br/>ECC-256 量子资源估算骤降"] --> B["2026-06-22<br/>白宫签署 EO 14412<br/>设定特定联邦系统迁移期限"]
    B --> C["2026-08<br/>IETF 发布 RFC 10024<br/>标准化 TLS 1.3 混合 KEM"]
    C --> D["2026-11-30<br/>Anthropic 发布 4 篇格密码论文<br/>CIRG 评估: 无现实短期威胁"]
    D --> E["2026-12-01~03<br/>NSA PP-26-4956 + 三部门声明<br/>+ 八大科技巨头联合背书"]
    E --> F["2027-01-01<br/>CNSA 2.0 新采购强制生效"]
```

1. **2026 年 3 月：量子破解硬件门槛大幅下探**
   - **Google Quantum AI**（联合斯坦福大学与以太坊基金会）发布研究，将破解 256 位椭圆曲线离散对数问题（ECDLP-256）的资源估算压缩至**不足 50 万物理量子比特**（约 1,200–1,450 逻辑量子比特，在高速超导架构上耗时仅 9–12 分钟），并罕见采用**零知识证明（ZK-proof）**替代完整攻击电路公开以实现负责任披露。
   - **Oratomic**（联合 Caltech、UC Berkeley）基于可重构中性原子架构，进一步提出理论门槛可下探至**约 1 万物理量子比特**。
   - 行业连锁反应：Google 与 Cloudflare 均将内部全面 PQC 迁移目标提前至 **2029 年**。
2. **2026 年 6 月 22 日：白宫签署 Executive Order 14412**
   - 题为《*Securing the Nation Against Advanced Cryptographic Attacks*》，要求适用的联邦高价值资产（HVA）和高影响系统在 **2030 年 12 月 31 日前采用 PQC 建立密钥**，并在 **2031 年 12 月 31 日前采用 PQC 进行数字签名**。这两项期限所在条款明确排除国家安全系统（NSS）。
3. **2026 年 8 月：IETF 正式发布 RFC 10024**
   - 将 TLS 1.3 后量子-传统混合密钥协商（PQ/T Hybrid）正式标准化，定义三大组合：`X25519MLKEM768`、`SecP256r1MLKEM768`、`SecP384r1MLKEM1024`。
4. **2026 年 11 月 16–30 日：Anthropic 格密码研究与社媒恐慌**
   - Anthropic 使用未发布的 Claude 模型发现并形式化证明（Lean 4）了 4 篇格密码理论论文，核心成果是针对结构化格（Ring-LWE / Module-LWE）的“银河级（Galactic）”拟多项式量子算法。
   - 11 月 28–30 日社交网络一度盛传“前沿 AI 已破解 RSA-2048”。11 月 30 日论文公开后，由 21 名独立密码学家组成的 **CIRG（Cryptography Incident Review Group）** 明确澄清：该算法对 NIST 标准参数（ML-KEM / ML-DSA）的实际计算开销超过 $2^{1000}$，**远慢于已知攻击且无任何现实威胁**，同时未影响非结构化格；**组织不应暂停 PQC 迁移**，但必须强化**密码敏捷性（Crypto-Agility）**与算法多样性。
5. **2026 年 12 月 1–3 日：美政府紧急公告与八大巨头联合行动**
   - **NSA 发布 PP-26-4956**，为国家安全系统（NSS）及更广泛组织提供“立即见效”的 6 步 PQC 加速操作手册。
   - **ONCD、NSA、CISA 联合声明**（12 月 2 日）：确认美国前沿 AI（政府措辞称 Super Intelligence, SI）实验室已私下披露影响部分现役密码系统安全评估的新数学发现，但明确安抚公众称**“目前不构成对现役加密的即时、广泛威胁”**。
   - **八大科技巨头罕见联合声明**（Amazon、Anthropic、Apple、Cloudflare、Google、Microsoft、OpenAI、Oracle）：共同背书美政府指引与 NIST PQC 标准（FIPS 203/204/205）。Cloudflare CEO Matthew Prince 公开称已听取简报并警告“不要忽视、不要低估”。WireGuard 作者 Jason Donenfeld 宣布启动 **WireGuard v2** 调研，并给出立即可用的 PSK 与混合 KEM 缓解方案。

---

## 三、原始材料深度解读与偏差评估

### 3.1 NSA 公告 PP-26-4956（原文核心拆解）

NSA 原文（共 7 页）并非恐慌性危机通报，而是一份高度工程化、按“**最快见效、覆盖最广（quick wins with the broadest reach first）**”排序的行动手册，紧扣 **EO 14412** 与 **CNSS Policy 15（2025 年 3 月版）**：

1. **全面清查密码资产（Inventory）**：覆盖 TLS、IPsec、SSH、PKI/证书、代码签名、Wi-Fi 与身份凭证；重点标记所有**未获 CNSA 2.0 或 CNSA 1.0 批准的算法**（原文明确点名：DSA、P-384/P-521 以外的椭圆曲线 ECDH/ECDSA、EdDSA、已废弃 DH 组、配对密码学 pairing-based cryptography）；标记含长期保密数据、面向公网或被广泛依赖的关键系统。
2. **优先升级 TLS 至 TLS 1.3**：利用配置变更即可快速降险。能启 PQC 则启 PQC；需要混合密钥交换时按 **IETF RFC 10024** 配置；暂无法启用 PQC 时退回 CNSA 1.0 最强经典配置，移除弱椭圆曲线及废弃 DH 组（如 IKE groups 22–24）；无法升级至 TLS 1.3 的系统至少锁定 CNSA 1.0 规范的 TLS 1.2 并纳入缓解计划。
3. **部署 PQC 证书颁发机构（CA）与信任根**：自建或联合供应商推进 PQC CA 升级，明确要求更新基础设施时验证根证书基线为 **RSA 3072（脚注允许遗留场景使用 2K）或 P-384**。
4. **替换/重构证书、PKI 与代码签名**：重新签发依赖弃用算法的 X.509 证书与 ICAM 身份凭证；用新算法重新签名软件、固件与更新包，并清理旧信任锚。
5. **通过软硬件更新开启 PQC**：优先为面向公网、广泛部署及共享基础设施打补丁以解锁原生 PQC；**升级后必须强制仅使用合规配置，严禁保留非 PQC 默认回退**；对无补丁产品向供应商发出 PQC 就绪度问询（引用 ASD/CISA/NSA 2026 联合采购指南）。
6. **不可升级系统的分级处置与实时监测**：制定 POA&M（行动与里程碑计划）或硬件换代计划，过渡期可升至 CNSA 1.0；实施网络隔离与流量路径限制；**部署实时流量检测（live traffic detection）**持续识别并清零残余弱密码流量。

#### CNSA 2.0 vs. 商用主流生态参数差异（重要区分）

| 能力域 | NSA CNSA 2.0 强制要求（NSS 适用） | 互联网商用主流实践（2026 现状） | 评估说明 |
| :--- | :--- | :--- | :--- |
| **密钥协商（KEM）** | `ML-KEM-1024`（FIPS 203，纯 PQ） | `X25519MLKEM768`（RFC 10024 混合） | 商用生态兼顾性能与双保险；NSA 针对 NSS 要求最高安全等级（Category 5）。 |
| **通用数字签名** | `ML-DSA-87`（FIPS 204） | 过渡期仍以 RSA/ECDSA 为主，逐步试点 ML-DSA / MTC | 公网 WebPKI 证书链 PQC 化因证书体积膨胀，进度滞后于密钥协商。 |
| **固件/软件签名** | `ML-DSA-87` 或有状态哈希签名 `LMS` / `XMSS`（推荐 LMS SHA-256/192） | 逐步引入 ML-DSA 或 LMS/XMSS | 硬件信任根极难事后修补，是采购阶段最高优先级。 |
| **备用签名（SLH-DSA）** | **不强制**（未纳入 CNSA 2.0 必选） | NIST FIPS 205 作为无状态哈希备份标准 | 若未来格密码出现非预期突破，SLH-DSA 与 LMS/XMSS 是关键逃生通道。 |
| **过渡经典基线（CNSA 1.0）** | `AES-256`、`SHA-384`、`P-384`、`RSA/DH ≥ 3072` | 仍大量存在 `P-256`、`X25519`、`Ed25519`、`RSA-2048` | 普通企业无需盲目照搬 CNSA 1.0 的纯经典 P-384，应直接迈向 RFC 10024 混合 PQC。 |

### 3.2 对 InfoQ 微信文章的客观核验与纠偏

InfoQ 文章准确捕捉了本次多方联动的新闻脉络，也负责任地标注了“256 位 ECC 告急”来自 Filippo Valsorda 的技术推演而非官方原文，但存在三处需要决策者警惕的**信息偏差与遗漏**：

1. **标题与威胁源的易混淆表述**：
   - 标题称“HTTPS、SSH 背后加密方法恐被破解”，正文中又将 Anthropic 11 月 30 日的格密码论文与美政府声明紧密串联。容易让非专业读者误以为 Anthropic 论文破解了 HTTPS/SSH。
   - **事实澄清**：Anthropic 公开的 4 篇论文针对的是**后量子格密码本身**（且需“银河级”量子算力，无实用价值）；真正引发政企联动的是**未公开简报中前沿 AI 实验室私下披露的其他数学进展**、3 月份量子比特估算骤降以及 2027 年 1 月 CNSA 2.0 采购大限的综合压力。
2. **对 Filippo Valsorda“256 位 ECC 经典破解”推演的平衡研判**：
   - **推演依据**：NSA 在第 1 节特意点名排查 `P-384/P-521` 之外的椭圆曲线、`EdDSA` 和 `pairing-based cryptography`，结合政府声明未提量子硬件新突破以及 Cloudflare CEO 的严厉措辞，Valsorda 推测 256 位经典椭圆曲线可能在经典算力下面临新弱点。
   - **反方/审慎观点（如 Haseeb Qureshi 等业内人士）**：
     - CNSA 1.0 自 **2016 年 10 月** 起就从未批准过 P-256 或 Ed25519（一直要求 P-384 / RSA-3072+），NSA 清单沿用既有 NSS 基线并不必然意味着“新零日突破”；
     - NSA 原文第 2 节明确认可 **RFC 10024** 混合模式（包含 `X25519MLKEM768` 和 `SecP256r1MLKEM768`），第 3 节脚注甚至仍允许遗留根证书使用 RSA-2048；
     - 若 256 位 ECC 已被经典计算机实用化破解，美政府不可能发布“不构成即时广泛威胁”的联合安抚声明。
   - **综合判断**：**不应按“明日即被破解”的末日模式恐慌性断网**，但应将 256 位经典 ECC 视为**安全边际正在快速收窄的过渡算法**——凡是涉及长期机密性（HNDL）或难以在线升级的硬件/协议，必须立即启动向混合 PQC 或纯 PQC 的迁移。
3. **忽略了生态就绪度的积极现状**：
   - 微信文章未提及主流浏览器、Cloudflare 和 OpenSSH 在 2026 年底的实际部署进度——事实上，**互联网表层（公网 HTTPS 与新版 SSH）的 PQC 密钥协商已大规模默认开启**，真正的短板在于企业内网、源站、VPN 与长生命周期软硬件。

---

## 四、2026 年底主流技术栈 PQC 就绪度评估

| 基础设施层级 | 代表产品 / 协议 | 2026 年 12 月就绪状态 | 风险暴露与短板 |
| :--- | :--- | :--- | :--- |
| **公网边缘 & 浏览器** | Cloudflare、Chrome、Edge、Firefox、Safari | **高就绪**：Cloudflare 统计约 **71%–73%** 人类 HTTPS 流量已默认启用 `X25519MLKEM768`。 | 仅覆盖“客户端→边缘”的密钥协商；**源站服务器（Origin）支持率仅约 18%**，且公网 Web 证书签名仍为经典算法。 |
| **核心密码库** | OpenSSL 3.5+、BoringSSL、Go 1.24+、rustls | **高就绪**：原生支持 FIPS 203（ML-KEM）及 RFC 10024 混合组。 | 大量老旧 Linux 发行版与遗留业务容器仍绑定 OpenSSL 1.1.1 / 3.0，存在显著版本滞后。 |
| **SSH 远程访问** | OpenSSH 10.0+（含 10.6 `WarnWeakCrypto`） | **高就绪**：默认使用 `mlkem768x25519-sha256`；旧版（9.0+）使用 `sntrup761x25519`。 | 存量老旧服务器、网络设备（交换机/路由器）SSH 守护进程升级缓慢；SSH 用户身份认证密钥仍普遍为 Ed25519/RSA。 |
| **现代 VPN** | WireGuard、IPsec (IKEv2) | **中低就绪**：WireGuard 原生握手绑定 X25519，v2 刚启动调研；IPsec 依赖厂商固件支持 RFC 9370 等混合扩展。 | WireGuard 现阶段需依赖**离线 256 位 PSK** 或**隧道内 ML-KEM 注入 PSK** 作为短期缓解。 |
| **企业 PKI / 代码与固件签名** | 内部 CA、HSM、Bootloader、OT/IoT 固件 | **低就绪（最大瓶颈）**：证书体积显著增大带来协议兼容性/MTU 分片问题；HSM 与芯片信任根更新周期长。 | 一旦硬件出厂固化经典签名根，后期几乎无法远程修复，构成最顽固的“密码债务”。 |

---

## 五、分阶段行动建议（面向企业与技术团队）

结合 NSA PP-26-4956 六步框架与商用互联网最佳实践，建议采取**“先止血防 HNDL、再清查建台账、后攻克 PKI 与硬件信任根”**的三阶段路线：

### 阶段一：0–30 天（快速止血与基线摸底）
- **公网入口即刻开启混合 PQC TLS 1.3**：检查 CDN、WAF、API 网关与负载均衡器（Nginx/Envoy/HAProxy），升级至支持 OpenSSL 3.5+/BoringSSL/Go 1.24+ 的版本，按 **RFC 10024** 开启 `X25519MLKEM768`（高合规场景同步配置 `SecP384r1MLKEM1024`），关闭 TLS 1.0/1.1 及弱 DH 组。
- **SSH 运维通道加固**：将跳板机、CI/CD Runner 与核心服务器 OpenSSH 升级至 **10.0+**，确保会话密钥协商默认走 `mlkem768x25519-sha256`，利用弱密码告警机制排查回退连接。
- **WireGuard / VPN 应急加固**：对承载高敏感业务的 WireGuard 隧道，立即启用 **256 位 Pre-Shared Key（PSK）**（将对称保密性锚定在抗量子的 ChaCha20 上），或评估支持隧道内 ML-KEM 动态轮换 PSK 的方案。

### 阶段二：1–6 个月（资产盘点、流量监控与供应链治理）
- **建立加密资产清单（CBOM / Cryptographic Inventory）**：自动化扫描全网公网及内网资产（TLS 源站、mTLS、IPsec、SSH、Wi-Fi、X.509 证书、代码签名流水线），按**数据保密年限**与**外部暴露面**划定 P0/P1/P2 优先级。
- **部署实时弱密码流量检测**：参照 NSA 第 6 步，在核心网络旁路或网关日志中监控握手协商算法，持续追踪回退至纯经典 RSA-2048 / P-256 的残余流量并推动清零。
- **锁定供应商与采购红线**：对云厂商、HSM、网络设备及关键 SaaS 供应商发出 PQC 就绪度问卷，在 2027 年起的新硬件采购合同中明确要求支持 **FIPS 203/204** 及**抗量子固件签名（ML-DSA 或 LMS/XMSS）**。

### 阶段三：6–24 个月（PKI 重构、不可升级资产隔离与密码敏捷性）
- **内部 PKI 与代码签名演进**：规划支持 PQC 的内部 CA 与信任链测试环境，评估大体积证书对现有客户端、中间件及网络 MTU 的影响；为软件发布与固件更新建立双签/抗量子签名过渡机制。
- **不可升级资产的隔离与退网（POA&M）**：对无法打补丁的遗留系统、工业控制（OT）或嵌入式设备，通过微隔离、前置 PQC 代理（TLS/IPsec 卸载）限制暴露面，并纳入固定资产淘汰预算。
- **架构级密码敏捷性（Crypto-Agility）**：吸取 Anthropic 格密码理论研究的警示——**不要将系统硬编码绑定在单一数学假设上**。抽象密码调用层，确保未来在 ML-KEM/ML-DSA 之外能够低成本切换至哈希签名（SLH-DSA/LMS）或其他非格类后量子候选算法。

---

## 六、关键参考来源

- **NSA Cybersecurity Advisory (PP-26-4956, Dec 2026 Ver 1.0)**: *Immediate Actions to Push Toward Post-Quantum*。[NSA 发布说明及公告入口](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
- **White House**: *Executive Order 14412 — Securing the Nation Against Advanced Cryptographic Attacks* (June 22, 2026)。[《联邦公报》原文](https://public-inspection.federalregister.gov/2026-12909.pdf)
- **IETF**: *RFC 10024 — Post-Quantum Traditional (PQ/T) Hybrid Key Agreement Mechanisms for TLS 1.3* (August 2026)。[RFC 10024 原文](https://www.rfc-editor.org/rfc/rfc10024.html)
- **NIST**: *FIPS 203 (ML-KEM)*, *FIPS 204 (ML-DSA)*, *FIPS 205 (SLH-DSA)*, *SP 800-208 (LMS/XMSS)*。[NIST 后量子密码标准](https://csrc.nist.gov/Projects/Post-Quantum-Cryptography/Post_Quantum_Cryptography-Standardization)
- **ONCD / NSA / CISA Joint Statement** (Dec 2, 2026)。[三部门联合声明原文](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf)
- **8-Company Tech Coalition Joint Statement** (Dec 2–3, 2026)
- **CIRG (Cryptography Incident Review Group)**: *Initial Assessment of Anthropic Lattice Cryptography Papers* (Nov 30, 2026)
- **Google Quantum AI & Oratomic**: *ECDLP-256 Quantum Resource Estimation Studies* (March 2026)
- **Filippo Valsorda / Jason A. Donenfeld (WireGuard) / Cloudflare Radar**: 2026 年 12 月技术分析与部署统计

---

## 七、延伸阅读

- 工程协议与 PQC 概念解析：[从经典公钥到后量子密码（PQC）：现代加密体系核心概念解析](2026-12-03-pqc-cryptography-concepts-guide.md) —— 系统拆解本文涉及的 DH/ECDH、RSA/ECDSA/EdDSA、HNDL、ML-KEM/ML-DSA、哈希签名、RFC 10024 混合模式及 WireGuard PSK、MTC、CBOM 等工程概念。
- 理论与数学底座：[现代密码学介绍：五个世界与公钥体系的数学底座](2026-11-27-cryptography-math-and-five-worlds.md) —— 深入梳理 P/NP/BQP、Impagliazzo 五个世界以及 RSA、ECC、LWE 格密码的完整数学推导。
