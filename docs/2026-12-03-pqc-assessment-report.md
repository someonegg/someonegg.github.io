# 2026 年 12 月后量子密码（PQC）紧急迁移事件综合评估报告

> **评估基准日期**：2026 年 12 月 3 日  
> **核心分析对象**：
> 1. 美国国家安全局（NSA）网络安全公告 **PP-26-4956（Ver 1.0, Dec 2026）**《*Immediate Actions to Push Toward Post-Quantum*》（7 页原文）
> 2. 关联英文一手资料：ONCD/NSA/CISA 联合声明、八大科技巨头联合声明、白宫行政令 **EO 14412**、**IETF RFC 10024**、Anthropic 11 月 30 日格密码论文与 **CIRG** 独立评估、Google Quantum AI / Oratomic 2026 年 3 月研究、Filippo Valsorda 与密码学界争论、WireGuard v2 声明及 Cloudflare/OpenSSH 2026 部署数据。

---

## 一、摘要

> **核心判断**：现役公钥加密（RSA、ECC、TLS、SSH）目前并未面临可立即利用的全面破解，但后量子密码（PQC）迁移的优先级已经明显提高。推动这一变化的因素包括量子攻击资源估算下调、前沿 AI 辅助密码分析进展、先截获后解密（HNDL）风险，以及即将生效的联邦合规期限。

| 评估维度 | 风险评级 | 说明 |
| :--- | :---: | :--- |
| 即时在网破解风险（现役 RSA/ECC） | 低–中 | 美政府（ONCD/NSA/CISA）联合声明指出，前沿 AI 进展目前不构成对现役加密的即时、广泛威胁；网传“256 位 ECC 已被经典破解”属于外围推断，未获官方确认。 |
| 先截获、后解密（HNDL）风险 | 高 | 可被截获、仍以经典算法建立会话密钥、且需要长期保密的流量，应优先迁移。具体风险取决于剩余保密期、截获机会和量子攻击能力出现的时间。 |
| 合规与供应链压力 | 高 | CNSA 2.0 新采购要求（2027-01-01）临近，EO 14412 为适用条款的联邦高价值资产及高影响系统设定 2030/2031 年迁移期限，头部厂商正将相关要求传导至供应链。 |
| 密码债务与迁移复杂度 | 极高 | Cloudflare 的客户端至边缘链路已有较高采用率。源站、VPN、内部 PKI、固件签名与硬件信任根需分别评估。 |

---

## 二、2026 年事件时间线与事实核查

```mermaid
flowchart LR
    A["2026-03<br/>Google Quantum AI & Oratomic<br/>ECC-256 量子资源估算下调"] --> B["2026-06-22<br/>白宫签署 EO 14412<br/>设定特定联邦系统迁移期限"]
    B --> C["2026-08<br/>IETF 发布 RFC 10024<br/>标准化 TLS 1.3 混合 KEM"]
    C --> D["2026-11-30<br/>Anthropic 发布 4 篇格密码论文<br/>CIRG 评估: 无现实短期威胁"]
    D --> E["2026-12-01~03<br/>NSA PP-26-4956 + 三部门声明<br/>+ 八家科技企业联合声明"]
    E --> F["2027-01-01<br/>CNSA 2.0 新采购要求生效"]
```

1. **2026 年 3 月：量子攻击资源估算下调**
   - **Google Quantum AI** 在 3 月 31 日公布估算。在论文设定的误码率和连接条件下，容错超导量子计算机可能在分钟级执行针对 256 位椭圆曲线离散对数的攻击，所需物理量子比特少于 50 万。[Google Quantum AI 研究说明](https://research.google/blog/safeguarding-cryptocurrency-by-disclosing-quantum-vulnerabilities-responsibly/)
   - **Oratomic** 等作者在 3 月 30 日提交的预印本中估计，可重构中性原子架构可将所需规模降至约 1 万个物理量子比特。论文给出的 P-256 数天运行时间对应约 2.6 万个物理量子比特的配置。这两项研究给出的是特定架构与纠错假设下的资源估算。[Oratomic 等人的预印本](https://arxiv.org/abs/2603.28627)
2. **2026 年 6 月 22 日：白宫签署 Executive Order 14412**
   - 题为《*Securing the Nation Against Advanced Cryptographic Attacks*》，要求适用的联邦高价值资产（HVA）和高影响系统在 2030 年 12 月 31 日前采用 PQC 建立密钥，并在 2031 年 12 月 31 日前采用 PQC 进行数字签名。这两项期限所在条款明确排除国家安全系统（NSS）。
3. **2026 年 8 月：IETF 发布 RFC 10024**
   - 将 TLS 1.3 后量子-传统混合密钥协商（PQ/T Hybrid）正式标准化，定义三组组合：`X25519MLKEM768`、`SecP256r1MLKEM768`、`SecP384r1MLKEM1024`。
4. **2026 年 11 月 16–30 日：Anthropic 格密码研究与社交网络传闻**
   - Anthropic 使用未发布的 Claude 模型发现并形式化证明（Lean 4）了 4 篇格密码理论论文，核心结果是针对结构化格（Ring-LWE / Module-LWE）的“银河级（Galactic）”拟多项式量子算法。
   - 11 月 28–30 日社交网络一度盛传“前沿 AI 已破解 RSA-2048”。11 月 30 日，密码学事件评估组（CIRG）指出，将新算法用于 NIST 的 ML-KEM 和 ML-DSA 参数时，所需计算量远高于此前已知的最佳攻击，建议继续迁移并关注算法多样性。该评估针对论文披露的攻击及现行参数。[CIRG 初步评估](https://cirg.org/statements/1/)
5. **2026 年 12 月 1–3 日：美政府公告与科技企业联合声明**
   - **NSA 发布 PP-26-4956**，面向国家安全系统（NSS）及更广泛组织给出 6 步 PQC 迁移操作指引。
   - **ONCD、NSA、CISA 联合声明**（12 月 2 日）：确认美国前沿 AI（声明措辞称 Super Intelligence, SI）实验室私下披露了影响部分现役密码系统安全评估的新数学发现，但同时说明“目前不构成对现役加密的即时、广泛威胁”。
   - **八家科技企业联合声明**（Amazon、Anthropic、Apple、Cloudflare、Google、Microsoft、OpenAI、Oracle）：共同支持美政府指引与 NIST PQC 标准（FIPS 203/204/205）。Cloudflare CEO Matthew Prince 公开称已听取简报，呼吁行业不要低估迁移紧迫性。WireGuard 作者 Jason Donenfeld 宣布启动 WireGuard v2 调研，并给出当前可用的 PSK 与混合 KEM 缓解方案。

---

## 三、NSA 迁移指引与商用技术栈就绪度

### 3.1 NSA 公告的六步迁移框架

本节按公告梳理适用于国家安全系统（NSS）的要求。其他组织可参考迁移步骤，并按自身监管、合同及系统要求确定算法与配置。

NSA 原文（共 7 页）按“见效最快、覆盖最广优先（quick wins with the broadest reach first）”的顺序组织迁移步骤，并与 EO 14412 和 CNSS Policy 15（2025 年 3 月版）衔接：

1. **清查密码资产（Inventory）**：覆盖 TLS、IPsec、SSH、PKI/证书、代码签名、Wi-Fi 与身份凭证；重点标记未获 CNSA 2.0 或 CNSA 1.0 批准的算法（原文明确点名 DSA、P-384/P-521 以外的椭圆曲线 ECDH/ECDSA、EdDSA、已废弃 DH 组、配对密码学）；同时标记承载长期保密数据、面向公网或被广泛依赖的关键系统。
2. **优先升级至 TLS 1.3**：通过配置变更快速降低风险。支持 PQC 时直接启用；需要混合密钥交换时按 IETF RFC 10024 配置；暂无法启用 PQC 时退回 CNSA 1.0 经典基线，移除弱椭圆曲线及废弃 DH 组（如 IKE groups 22–24）；无法升级至 TLS 1.3 的系统至少锁定 CNSA 1.0 规范的 TLS 1.2 并纳入缓解计划。
3. **部署 PQC 证书颁发机构（CA）与信任根**：自建或联合供应商推进 PQC CA 升级，更新基础设施时验证根证书基线为 RSA 3072（脚注允许遗留场景使用 2048 位）或 P-384。
4. **替换证书、PKI 与代码签名**：重新签发依赖弃用算法的 X.509 证书与 ICAM 身份凭证；用新算法重新签名软件、固件与更新包，并清理旧信任锚。
5. **通过软硬件更新启用 PQC**：优先为面向公网、广泛部署及共享基础设施打补丁以启用原生 PQC；升级后强制仅使用合规配置，避免保留非 PQC 默认回退；对无补丁产品向供应商发出 PQC 就绪度问询（引用 ASD/CISA/NSA 2026 联合采购指南）。
6. **不可升级系统的分级处置与实时监测**：制定 POA&M（行动与里程碑计划）或硬件换代计划，过渡期可升至 CNSA 1.0；实施网络隔离与流量路径限制；部署实时流量检测（live traffic detection）持续识别并清理残余弱密码流量。

### 3.2 NSS 合规要求与商用部署基线

| 能力域 | NSA CNSA 2.0 要求（NSS 适用） | 互联网商用主流实践（2026 现状） | 说明 |
| :--- | :--- | :--- | :--- |
| 密钥协商（KEM） | `ML-KEM-1024`（FIPS 203，纯 PQ） | `X25519MLKEM768`（RFC 10024 混合） | 商用生态偏向混合模式以兼顾性能与双算法保障；NSA 针对 NSS 要求最高安全等级（Category 5）。 |
| 通用数字签名 | `ML-DSA-87`（FIPS 204） | 过渡期仍以 RSA/ECDSA 为主，逐步试点 ML-DSA / MTC | 公网 WebPKI 受证书体积膨胀和兼容性影响，进度慢于密钥协商。 |
| 固件/软件签名 | `ML-DSA-87` 或有状态哈希签名 `LMS` / `XMSS`（推荐 LMS SHA-256/192） | 逐步引入 ML-DSA 或 LMS/XMSS | 采购时应确认设备信任根支持的验签算法。 |
| 备用签名（SLH-DSA） | 不强制（未纳入 CNSA 2.0 必选） | NIST FIPS 205 作为无状态哈希备用标准 | 为格密码之外保留独立的签名路线。 |
| 过渡经典基线（CNSA 1.0） | `AES-256`、`SHA-384`、`P-384`、`RSA/DH ≥ 3072` | 仍大量存在 `P-256`、`X25519`、`Ed25519`、`RSA-2048` | 商用组织按适用要求和互操作性选择过渡配置。 |

### 3.3 商用技术栈的部署现状（2026 年 12 月）

密钥协商的部署进度因链路而异。公网边缘、主流密码库和新版 OpenSSH 已具备较高就绪度，源站和 VPN 仍有覆盖缺口。证书、代码和固件签名需要更新信任链，其中固化在硬件中的信任根最难迁移。下表中的「支持」表示产品具备相关能力，实际使用仍取决于配置和对端协商。

| 基础设施层级 | 代表产品 / 协议 | 2026 年 12 月就绪状态 | 风险暴露与短板 |
| :--- | :--- | :--- | :--- |
| 公网边缘与源站 | Cloudflare、浏览器、源站服务器 | Cloudflare 于 12 月 3 日披露，浏览器发起并接入其网络的连接中，约 73% 使用后量子密钥协商。[Cloudflare 部署说明](https://blog.cloudflare.com/project-quantum-leap/) | 这项统计覆盖客户端到 Cloudflare 边缘。Cloudflare 到源站是另一段连接，发布说明确认平台支持后量子加密，实际协商情况需单独测量。浏览器到边缘的证书认证仍使用经典算法。 |
| 核心密码库 | OpenSSL 3.5+、BoringSSL、Go 1.24+、rustls | 高就绪：原生支持 FIPS 203（ML-KEM）及 RFC 10024 混合组。 | 大量老旧 Linux 发行版与遗留业务容器仍绑定 OpenSSL 1.1.1 / 3.0，存在明显版本滞后。 |
| SSH 远程访问 | OpenSSH 10.0+（含 10.6 `WarnWeakCrypto`） | 高就绪：默认使用 `mlkem768x25519-sha256`；旧版（9.0+）使用 `sntrup761x25519`。 | 存量老旧服务器、网络设备（交换机/路由器）SSH 守护进程升级缓慢；SSH 用户身份认证密钥仍普遍为 Ed25519/RSA。 |
| 现代 VPN | WireGuard、IPsec (IKEv2) | 中低就绪：WireGuard 原生握手绑定 X25519，v2 刚启动调研；IPsec 依赖厂商固件支持 RFC 9370 等混合扩展。 | WireGuard 现阶段需依赖离线 256 位 PSK 或隧道内 ML-KEM 注入 PSK 作为短期缓解。 |
| 企业 PKI / 代码与固件签名 | 内部 CA、HSM、Bootloader、OT/IoT 固件 | 低就绪（主要瓶颈）：证书体积明显增大，带来兼容性与 MTU 分片问题；HSM 与芯片信任根更新周期长。 | 一旦硬件出厂固化经典签名根，后期几乎无法远程修复，往往需要随硬件换代解决。 |

---

## 四、面向企业的分阶段迁移建议

以下三阶段是本报告面向企业与技术团队的规划建议。NSS 和适用的联邦系统应分别按各自的规则与期限执行，其他组织应结合监管、合同和业务风险制定计划。优先加固可启用混合密钥协商的入口和运维通道，同时启动资产摸底，再推进 PKI、签名链与硬件信任根迁移。

### 阶段一：0–30 天（入口加固与基线摸底）
- **公网入口启用混合 PQC TLS 1.3**：检查 CDN、WAF、API 网关与负载均衡器（Nginx/Envoy/HAProxy），升级至支持 OpenSSL 3.5+/BoringSSL/Go 1.24+ 的版本，按 RFC 10024 开启 `X25519MLKEM768`（若受特定合规基线约束则以合规要求为准），关闭 TLS 1.0/1.1 及弱 DH 组。
- **SSH 运维通道加固**：将跳板机、CI/CD Runner 与核心服务器 OpenSSH 升级至 10.0+，确保会话密钥协商默认使用 `mlkem768x25519-sha256`，利用弱密码告警机制排查回退连接。
- **WireGuard / VPN 短期缓解**：对承载高敏感业务的 WireGuard 隧道，启用 256 位预共享密钥（PSK），或评估支持隧道内 ML-KEM 动态轮换 PSK 的方案。

### 阶段二：1–6 个月（资产盘点、流量监控与供应链治理）
- **建立密码资产清单（CBOM）**：扫描公网及内网资产（TLS 源站、mTLS、IPsec、SSH、Wi-Fi、X.509 证书、代码签名流水线），按数据保密年限与外部暴露面划分优先级。
- **部署实时弱密码流量检测**：参照 NSA 第 6 步，在核心网络旁路或网关日志中监控实际握手协商算法，追踪回退至纯经典 RSA-2048 / P-256 的残余流量并逐步清理。
- **明确供应商与采购要求**：向云厂商、HSM、网络设备及关键 SaaS 供应商发出 PQC 就绪度问卷，在后续采购合同中按系统用途明确要求支持 FIPS 203/204 及抗量子固件签名（ML-DSA 或 LMS/XMSS）。

### 阶段三：6–24 个月（PKI 重构、不可升级资产隔离与密码敏捷性）
- **内部 PKI 与代码签名演进**：搭建支持 PQC 的内部 CA 与信任链测试环境，评估大体积证书对现有客户端、中间件及网络 MTU 的影响；为软件发布与固件更新建立双签或抗量子签名过渡机制。
- **不可升级资产的隔离与退网（POA&M）**：对无法打补丁的遗留系统、工业控制（OT）或嵌入式设备，通过微隔离、前置 PQC 代理（TLS/IPsec 卸载）收敛暴露面，并纳入固定资产淘汰预算。
- **建设密码敏捷性（Crypto-Agility）**：避免将业务和基础设施硬编码绑定在单一数学假设上。抽象密码调用层并验证替换路径，确保未来在 ML-KEM/ML-DSA 之外能够按需切换至哈希签名（SLH-DSA/LMS）或其他非格候选算法。

---

## 五、名词与缩写速查

### 机构与评估方

| 名词 | 全称与本文角色 |
| :--- | :--- |
| NSA | 美国国家安全局（National Security Agency）。发布本文讨论的迁移公告及 NSS 密码配置指引。 |
| ONCD | 美国国家网络总监办公室（Office of the National Cyber Director）。参与联邦网络政策协调，并与 NSA、CISA 联合发布声明。 |
| CISA | 美国网络安全与基础设施安全局（Cybersecurity and Infrastructure Security Agency）。参与联合声明，并向关键基础设施运营者提供迁移指导。 |
| NIST | 美国国家标准与技术研究院（National Institute of Standards and Technology）。制定 ML-KEM、ML-DSA、SLH-DSA 等算法标准。 |
| IETF | 互联网工程任务组（Internet Engineering Task Force）。制定 TLS 等互联网协议及其扩展的技术规范。 |
| CIRG | 密码学事件评估组（Cryptography Incident Review Group）。对 Anthropic 披露的格密码研究给出独立技术评估。 |

### 政策、标准与适用对象

| 名词 | 含义与本文角色 |
| :--- | :--- |
| PP-26-4956 | NSA 网络安全公告编号，正文第三章（3.1 节）的六步迁移框架来源。 |
| EO 14412 | 美国第 14412 号行政命令（Executive Order 14412）。本文讨论的密钥建立与签名期限适用于相关条款覆盖的联邦系统，两项条款均排除 NSS。 |
| CNSS Policy 15 | 美国国家安全系统委员会（Committee on National Security Systems）的政策文件，规定 NSS 使用密码技术的政策框架。 |
| CNSA 1.0 / 2.0 | 商用国家安全算法套件（Commercial National Security Algorithm Suite）。1.0 是本文讨论的经典过渡基线，2.0 指定 NSS 采用的后量子算法与参数。 |
| FIPS 203 / 204 / 205 | 美国联邦信息处理标准（Federal Information Processing Standards）。依次定义 ML-KEM 密钥封装、ML-DSA 格签名和 SLH-DSA 无状态哈希签名。 |
| RFC 10024 / PQ/T | RFC 10024 定义 TLS 1.3 的后量子与传统（Post-Quantum Traditional）混合密钥协商机制。 |
| NSS / HVA | NSS 是国家安全系统（National Security Systems）；HVA 是高价值资产（High Value Assets）。两者在本文涉及的要求中应按具体条款判断。 |

### 风险与迁移术语

| 名词 | 含义与本文角色 |
| :--- | :--- |
| PQC / KEM | PQC 是后量子密码（Post-Quantum Cryptography）；KEM 是密钥封装机制（Key Encapsulation Mechanism），用于建立共享秘密。 |
| HNDL | 先截获、后解密（Harvest Now, Decrypt Later）。保存今天的密文和握手数据，等日后具备攻击能力再尝试解密。 |
| PKI / CA / HSM | 公钥基础设施（Public Key Infrastructure）、证书颁发机构（Certificate Authority）、硬件安全模块（Hardware Security Module）。迁移时分别关注信任链、证书签发和密钥保护能力。 |
| PSK | 预共享密钥（Pre-Shared Key）。本文讨论用它为 WireGuard 握手额外混入对称秘密。 |
| CBOM | 密码物料清单（Cryptographic Bill of Materials）。记录资产所用的算法、密钥与证书，作为迁移排查和验收的依据。 |
| POA&M | 行动与里程碑计划（Plan of Action and Milestones）。记录暂不能升级的资产、缓解措施与整改时间。 |
| 密码敏捷性 | Crypto-Agility。系统能按需要更换算法、参数和密钥材料，并验证替换后的互操作性和回退行为。 |

---

## 六、关键参考来源

- **NSA Cybersecurity Advisory (PP-26-4956, Dec 2026 Ver 1.0)**: *Immediate Actions to Push Toward Post-Quantum*。[NSA 发布说明及公告入口](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/)
- **White House**: *Executive Order 14412 — Securing the Nation Against Advanced Cryptographic Attacks* (June 22, 2026)。[《联邦公报》原文](https://public-inspection.federalregister.gov/2026-12909.pdf)
- **IETF**: *RFC 10024 — Post-Quantum Traditional (PQ/T) Hybrid Key Agreement Mechanisms for TLS 1.3* (August 2026)。[RFC 10024 原文](https://www.rfc-editor.org/rfc/rfc10024.html)
- **NIST**: *FIPS 203 (ML-KEM)*, *FIPS 204 (ML-DSA)*, *FIPS 205 (SLH-DSA)*, *SP 800-208 (LMS/XMSS)*。[NIST 后量子密码标准](https://csrc.nist.gov/Projects/Post-Quantum-Cryptography/Post_Quantum_Cryptography-Standardization)
- **ONCD / NSA / CISA Joint Statement** (Dec 2, 2026)。[三部门联合声明原文](https://www.whitehouse.gov/wp-content/uploads/2026/12/Encryption-Statement.pdf)
- **8-Company Tech Coalition Joint Statement** (Dec 2–3, 2026)
- **CIRG**：[Anthropic 格密码研究初步评估（2026-11-30）](https://cirg.org/statements/1/)
- **量子资源估算**：[Google Quantum AI 研究说明](https://research.google/blog/safeguarding-cryptocurrency-by-disclosing-quantum-vulnerabilities-responsibly/)、[Oratomic 等人的预印本](https://arxiv.org/abs/2603.28627)
- **Cloudflare**：[Project Quantum Leap 部署说明（2026-12-03）](https://blog.cloudflare.com/project-quantum-leap/)
- **Filippo Valsorda / Jason A. Donenfeld (WireGuard)**：2026 年 12 月技术分析

---

## 七、延伸阅读

- 工程协议与 PQC 概念解析：[[2026-12-03-pqc-cryptography-concepts-guide.md|从经典公钥到后量子密码（PQC）：现代加密体系核心概念解析]] —— 系统拆解本文涉及的 DH/ECDH、RSA/ECDSA/EdDSA、HNDL、ML-KEM/ML-DSA、哈希签名、RFC 10024 混合模式及 WireGuard PSK、MTC、CBOM 等工程概念。
- 理论与数学底座：[[2026-11-27-cryptography-math-and-five-worlds.md|现代密码学介绍：五个世界与公钥体系的数学底座]] —— 深入梳理 P/NP/BQP、Impagliazzo 五个世界以及 RSA、ECC、LWE 格密码的完整数学推导。
