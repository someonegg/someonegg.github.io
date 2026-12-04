# 现代密码学介绍：五个世界与公钥体系的数学底座

> **文档定位**：本文侧重计算复杂性与密码学的数学底座，系统梳理经典公钥体系（RSA、ECC）与后量子路线（格密码、哈希签名、编码密码）的底层假设与核心推导。  
> **阅读主线**：沿着 **“计算复杂性基础（P/NP/BQP） $\rightarrow$ Impagliazzo 五个世界与安全归约 $\rightarrow$ RSA / ECC / LWE 格密码的代数推导 $\rightarrow$ 非格后量子路线与 AI 影响评估”** 展开；若希望先建立协议与工程全局观，可跳过第四至六章的推导，并配合阅读 [[2026-12-03-pqc-cryptography-concepts-guide.md|从经典公钥到后量子密码（PQC）：现代加密体系核心概念解析]]。

---

## 一、计算复杂性基础：P、NP、NP-Complete、co-NP 与 BQP

计算复杂性理论关注的核心问题是：随着输入规模 $n$ 增长，求解一个问题所需的计算资源（主要是时间）如何增长。在“判定问题（答案为是或否）”的框架下，几个基础复杂性类如下：

| 复杂性类 | 直观含义 | 常见例子 |
| :--- | :--- | :--- |
| P（Polynomial Time） | 确定性经典计算机能在输入规模 $n$ 的多项式时间 $O(n^k)$ 内直接求解。 | 排序、最短路径、素性判定（AKS 算法） |
| NP（Nondeterministic Polynomial Time） | 求解可能困难，但给定一个候选解（证书/witness），能在多项式时间内验证其正确性。 | 数独、旅行商判定版、3-SAT、大整数分解 |
| NP-Complete（NP 完全） | NP 中最难的一批问题：NP 内所有问题都能在多项式时间内归约到它们。 | 3-SAT、图着色、团问题（Clique）、哈密顿回路 |
| NP-Hard（NP 难） | 至少和 NP 完全问题一样难，但本身不一定在 NP 内（可能无法在多项式时间内验证）。 | 停机问题、部分博弈最优策略 |
| co-NP | “否”的答案可以在多项式时间内验证（对应 NP 是“是”能被快速验证）。 | 证明一个布尔公式恒为真（TAUTOLOGY） |
| BQP | 量子计算机能在多项式时间内以高概率求解的问题。 | 大整数分解、离散对数（Shor 算法） |

### 这些复杂性类之间的关系

理解它们的关系时，需要区分已证明的结论与学界普遍猜想：

1. **已证明的包含关系**
   - $\text{P} \subseteq (\text{NP} \cap \text{co-NP})$：能直接高效求解的问题，自然既能快速验证“是”，也能快速验证“否”。
   - $\text{NP-Complete} = \text{NP} \cap \text{NP-Hard} \subseteq \text{NP}$：只要其中任意一个问题落入 $\text{P}$，就会推出 $\text{P} = \text{NP} = \text{co-NP}$。
   - $\text{P} \subseteq \text{BQP} \subseteq \text{PSPACE}$：量子计算机可以模拟经典确定性计算，经典计算机也可以用多项式空间模拟量子振幅演化。
2. **普遍猜想的结构（尚未证明）**
   - $\text{NP}$ 与 $\text{co-NP}$ 相交但不重合：交集 $\text{NP} \cap \text{co-NP}$ 包含 $\text{P}$，但通常认为比 $\text{P}$ 更大；若某个 NP 完全问题落入 $\text{co-NP}$，则会推出 $\text{NP} = \text{co-NP}$。
   - 存在 NP-Intermediate（中间地带）：Ladner 定理证明，只要 $\text{P} \neq \text{NP}$，就必然存在既不在 $\text{P}$ 中、也不是 $\text{NP-Complete}$ 的问题。大整数分解与离散对数通常被认为位于 $(\text{NP} \cap \text{co-NP}) \setminus \text{P}$。
   - $\text{BQP}$ 与 $\text{NP}$ 互不包含：
     - 量子计算机并不能高效求解所有 NP 问题，学界普遍认为 $\text{NP-Complete} \not\subseteq \text{BQP}$（Grover 算法仅提供平方根加速，复杂度仍是指数级）。
     - 反过来，$\text{BQP}$ 中也被认为存在不在 $\text{NP}$ 内的问题（例如部分量子系统模拟与采样问题）。
     - Shor 算法表明大整数分解与离散对数落在 $\text{BQP} \cap (\text{NP} \cap \text{co-NP})$ 中；而 LWE 格密码依赖的高维格近似问题，目前被普遍认为在 $\text{BQP}$ 之外。

```text
                     PSPACE
   ┌────────────────────────────────────────────┐
   │         NP                      co-NP      │
   │  ┌───────────────┐      ┌───────────────┐  │
   │  │  NP-Complete  │      │co-NP-Complete │  │
   │  │  (3-SAT etc.) │      │  (TAUTOLOGY)  │  │
   │  │     ┌─────────┴──────┴─────────┐     │  │
   │  │     │        NP & co-NP        │     │  │
   │  │     │  ┌────────────────────┐  │     │  │
   │  │     │  │   BQP (Shor etc.)  │  │     │  │
   │  │     │  │   ┌────────────┐   │  │     │  │
   │  │     │  │   │     P      │   │  │     │  │
   │  │     │  │   └────────────┘   │  │     │  │
   │  │     │  │  Factoring / DLP   │  │     │  │
   │  │     │  └────────────────────┘  │     │  │
   │  │     │   Lattice approx. probs  │     │  │
   │  │     │  (believed outside BQP)  │     │  │
   │  └─────┴──────────────────────────┴─────┘  │
   │      └─ BQP also extends outside NP ─┘     │
   └────────────────────────────────────────────┘
```

> 注：上图展示的是学界普遍猜想的典型关系（其中 `Factoring / DLP` 指大整数分解与离散对数，`Lattice approx. probs` 指部分格近似问题）。

### 三个常见误区

1. **大数分解不在已知的 NP-Complete 中**
   大数分解的判定版本（“给定 $N$ 和 $K$，问 $N$ 是否有小于 $K$ 的非平凡因子”）同时属于 $\text{NP}$ 和 $\text{co-NP}$，即位于 $\text{NP} \cap \text{co-NP}$。学界普遍猜想它属于 NP-Intermediate（介于 P 和 NP-Complete 之间）。
   - 如果一个 $\text{NP} \cap \text{co-NP}$ 中的问题被证明是 NP-Complete，会导致 $\text{NP} = \text{co-NP}$（学界普遍认为这不太可能成立）。
   - 因此，即使证明了“大数分解在 P 中”，也不能推出 $P = NP$。
2. **VP vs VNP 与 P vs NP 的关系**
   VP vs VNP 是 Leslie Valiant 提出的代数版 P vs NP，研究计算多元多项式所需的算术电路（只含加法与乘法门）规模，典型对比是行列式（Determinant，在 VP 中）与积和式（Permanent，VNP-Complete）。在 VP vs VNP 的局部子问题上取得进展，并不等同于解决 P vs NP 或攻破现代密码学。
3. **理论多项式时间 $\neq$ 工程可破解性**
   即便某算法在理论上属于 P，如果时间复杂度是 $O(n^{50})$ 或常数项极大，面对 2048-bit 密钥在现实中依然不可行；反之，即便是指数或亚指数算法，如果常数和低阶项被大幅压缩，也可能在现实参数尺度下构成实质风险。

---

## 二、从 P vs NP 到密码学：Impagliazzo 的“五个世界”

把“现代密码学安全”等同于“$P \neq NP$”是一个常见误解，原因有两点：

1. **$P \neq NP$ 只是必要条件，不是充分条件**：如果 $P = NP$，几乎所有基于计算复杂度的现代密码都会失效（“存在密钥能把密文解成合法明文”本身就是一个可快速验证的 NP 问题）；但反过来，即便证明了 $P \neq NP$，密码学依然未必能建立。
2. **最坏情况（Worst-case）与平均情况（Average-case）的区别**：P vs NP 讨论的是最坏情况难度——只要存在极少数极难的实例，问题就不在 P 中。而密码学需要的是平均情况难度——随机生成一把密钥，必须在绝大多数情况下都难以破解。

1995 年，计算机科学家 Russell Impagliazzo 在论文 *A Personal View of Average-Case Complexity* 中，按计算困难性由弱到强，将可能存在的计算世界划分为五个层次（Impagliazzo's Five Worlds）：

### 1. Algorithmica（算法乌托邦）
- **假设**：$P = NP$（或存在高效随机算法解决所有 NP 问题，即 $NP \subseteq BPP$）。
- **特点**：任何“解容易验证”的问题都能高效自动求解，包括芯片布线、药物分子设计、调度优化、程序合成，以及寻找较短的数学定理证明。
- **密码学状态**：基于计算复杂度的现代密码全部失效，只剩下信息论安全方案（如密钥长度等于明文长度且不可复用的一次性密码本 OTP）。

### 2. Heuristica（启发式世界）
- **假设**：$P \neq NP$（最坏情况确实存在难解实例），但平均情况容易——对自然分布或随机生成的 NP 实例，总能用启发式算法在多项式时间内求解。
- **特点**：理论上 $P \neq NP$ 成立，但工程体验接近 Algorithmica。难解实例罕见且难以构造，现实中绝大多数优化与推理问题都能被快速解决。
- **密码学状态**：依然无法建立。随机生成的密钥大概率会被启发式算法破解。

### 3. Pessiland（悲观之地）
- **假设**：平均情况下存在难解的 NP 问题，但不存在单向函数（One-Way Functions, OWF）。
- **特点**：既得不到高效算法的好处，也建不起现代密码学。单向函数 $y = f(x)$ 的关键在于能同时生成一道难题 $y$ 及其答案 $x$（先选秘密 $x$，再轻松算出公开的 $y$，外人从 $y$ 反推不出 $x$）。在 Pessiland 中，可以随机生成无人能解的难题，但连生成者自己也不知道答案，因此无法做成“带钥匙的锁”。
- **密码学状态**：依然无法建立。没有单向函数，对称加密、安全哈希和伪随机数生成器都无法构造。

### 4. Minicrypt（微密码世界）
- **假设**：存在单向函数（OWF），但不存在公钥密码或密钥交换协议。
- **特点**：可以构建对称加密（如 AES）、密码学哈希（如 SHA-256）、伪随机数生成器（PRG）和基于哈希的数字签名。
- **局限**：通信双方如果事先在线下安全交换过共享密钥，就能保密通信；但素未谋面的双方无法在公开网络上临时协商出共享密钥，HTTPS/TLS、网银和远程安全登录这类基础设施将无法按现有方式运作。

### 5. Cryptomania（密码狂热世界）
- **假设**：不仅存在单向函数，还存在具备特殊结构的陷门单向函数或密钥交换协议（以及全同态加密 FHE、零知识证明 ZKP 等）。
- **特点**：素未谋面的双方可以在公开信道上通过交互协商出共享密钥。
- **现实对应**：这是现代密码学默认所处的世界，支撑着互联网通信、区块链和云计算的公钥基础设施。

> **两组基础概念的分界**
> - **计算安全 vs. 信息论安全**：除一次性密码本（OTP，密钥与明文等长且不复用，对手算力无限也无法破解）属于信息论安全外，现代密码学大多属于计算安全，依赖攻击者在有限算力与时间内无法完成求解。
> - **单向函数（OWF）vs. 陷门单向函数（Trapdoor OWF）**：普通单向函数只保证正向容易、逆向困难，足以支撑 Minicrypt 中的对称加密、哈希与哈希签名；陷门单向函数则额外保留一条仅持钥人掌握的逆向通道，使公开密钥交换和公钥加密成为可能，也就是进入 Cryptomania 的条件。

### 五个世界对比

| 世界名称 | $P \neq NP$? | 平均情况难? | 存在单向函数? | 存在公钥密码? | 简述 |
| :--- | :---: | :---: | :---: | :---: | :--- |
| 1. Algorithmica | 否 | 否 | 否 | 否 | 算法全胜，计算安全密码失效 |
| 2. Heuristica | 是 | 否 | 否 | 否 | 理论上难，但常见实例大多可快速求解 |
| 3. Pessiland | 是 | 是 | 否 | 否 | 题目解不出，也造不出单向函数 |
| 4. Minicrypt | 是 | 是 | 是 | 否 | 有对称加密与哈希，无公开密钥交换 |
| 5. Cryptomania | 是 | 是 | 是 | 是 | 支持公钥密码与密钥交换（当前假设） |

### 五个世界对当下的意义

1. **界定不同密码体系失效时的理论边界**
   如果 RSA 和 ECC 被量子计算机或经典算法攻破，现实工程会面临严峻的迁移压力；但从理论上看，只要 LWE 格密码等后量子公钥体系仍然安全，密码学依然处在 Cryptomania。即使最极端情况下所有已知公钥结构同时失效，只要 AES 和 SHA-256 保持安全，退回的也是 Minicrypt，而不是 $P = NP$ 的 Algorithmica。
2. **Pessiland 的边界正在被进一步研究**
   2020 年，Yanyi Liu 和 Rafael Pass 证明：单向函数的存在等价于“时间有界柯尔莫哥洛夫复杂度（$K^t$）”的平均情况困难性。这一结果在特定自然意义下推进了排除 Pessiland 的理论研究。
3. **AI 与 Heuristica 的类比**
   前沿 AI（大模型结合搜索与形式化验证）短期内不太可能证明 $P = NP$，但它擅长在真实分布上发现强启发式策略。在数学证明、组合优化、蛋白质折叠和软件工程等领域，最坏情况依然难解，但大量实际关心的实例正变得越来越容易求解，这在体验上有些接近局部的 Heuristica。

---

## 三、主流密码体系的底层数学假设对比

现代密码学证明方案安全的常用方法是**安全归约（Reduction）**：不是直接证明“绝对没人能破”，而是证明“如果存在高效算法能攻破该方案，就能把它作为子程序，用来高效解决一个公认的数学难题”。

不同密码体系归约到不同的底层数学难题，单个体系失效并不会自动波及其他体系：

| 分类 | 密码体系（用途） | 代表算法 | 底层数学假设 | 当前最优经典攻击复杂度 | 面对大数分解突破 | 面对量子计算机（Shor / Grover） |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| 对称与哈希<br/>*(Minicrypt)* | 对称加密 / 哈希<br/>（数据加密、摘要、KDF） | AES-256、ChaCha20、SHA-256/384 | 伪随机置换（PRP）/ 单向性 / 抗碰撞性（无单一数论结构） | 指数级（穷举 $O(2^k)$） | 不受影响 | 依然安全（Grover 仅平方根加速，加倍密钥即可） |
| 经典公钥<br/>*(Cryptomania，不抗量子)* | RSA<br/>（数字签名、早期加密） | RSA-2048 / 3072 | 大整数分解（IFP）/ RSA 假设：已知 $N = pq$ 与 $c \equiv m^e \pmod N$，求 $p, q$ 或 $m$ 困难 | 亚指数级（普通数域筛法 GNFS） | 直接失效 | 直接失效（Shor 算法） |
| 经典公钥<br/>*(Cryptomania，不抗量子)* | 传统 DH（FFDH）<br/>（密钥交换、DSA 签名） | DHE-3072、DSA | 有限域离散对数（DLP）：已知 $p, g, g^a \bmod p$，反推指数 $a$ 困难 | 亚指数级（数域筛法 NFS） | 不受直接影响（数学结构相近） | 直接失效（Shor 算法） |
| 经典公钥<br/>*(Cryptomania，不抗量子)* | ECC<br/>（ECDH 密钥交换、ECDSA/EdDSA 签名） | X25519、P-256、secp256k1、Ed25519 | 椭圆曲线离散对数（ECDLP）：已知基点 $G$ 与 $Q = kG$，反推标量 $k$ 困难 | 指数级 $O(\sqrt{n})$（Pollard's rho） | 不受直接影响 | 直接失效（Shor 算法） |
| 后量子密码<br/>*(Cryptomania)* | 后量子格密码<br/>（KEM 密钥封装、数字签名） | ML-KEM (Kyber)、ML-DSA (Dilithium) | 格困难问题（LWE / Module-LWE / SVP）：高维格中含噪声线性方程求解或寻最短向量 | 指数级（BKZ 等格规约算法） | 不受影响 | 目前抗量子（无已知多项式量子算法） |
| 后量子密码<br/>*(Cryptomania，非格路线)* | 后量子编码密码<br/>（KEM 密钥封装） | HQC、Classic McEliece | 一般线性码译码难题（Syndrome Decoding）：在含随机错误的高维线性码中恢复原码字 | 指数级（信息集译码 ISD） | 不受影响 | 目前抗量子（`ML-KEM` 的非格备用路线） |
| 后量子密码<br/>*(Minicrypt，非格路线)* | 后量子哈希签名<br/>（数字签名、固件签名） | LMS / XMSS、SLH-DSA (SPHINCS+) | 哈希函数单向性与抗碰撞性（纯单向函数假设，不依赖格或数论结构） | 指数级（哈希碰撞 / 原像搜索） | 不受影响 | 抗量子（独立于格密码的签名路线） |

为了避免把全部后量子安全押注在单一数学假设（如结构化格）上，两类公钥功能都保留了异构备选：密钥封装方面有格密码 `ML-KEM` 与编码密码 `HQC` / `Classic McEliece`，数字签名方面有格密码 `ML-DSA` 与哈希签名 `LMS` / `XMSS` / `SLH-DSA`。

### 为什么 RSA 是亚指数攻击，而 ECC 是指数攻击？
- **RSA** 的最优经典分解算法是**普通数域筛法（GNFS）**，复杂度为亚指数级：
  $$
  L_N\left[\frac{1}{3}, c\right] = \exp\left((c + o(1)) (\ln N)^{1/3} (\ln \ln N)^{2/3}\right)
  $$
  它利用了整数环中“光滑数（小素因子乘积）”的代数结构。因此 RSA 需要 3072 bit 密钥才能达到约 128 bit 安全强度。
- **ECC** 的一般椭圆曲线群缺乏类似的光滑数映射结构，目前只能使用通用群算法，复杂度为 $O(\sqrt{n})$，因此 256 bit 密钥即可达到约 128 bit 安全强度。
- **什么情况下两者会“一起被破”？**
  在量子世界中，**Shor 算法**解决的是更底层的**阿贝尔隐子群问题（Abelian Hidden Subgroup Problem）**，大数分解（模幂周期查找）与离散对数都是它的特例，因此量子计算机会同时击穿 RSA 和 ECC。在经典世界中，除非发现了某种统一的数论/代数几何新工具，否则单纯的大数分解突破不会自动波及 ECC。

---

## 四、RSA 的数学推导

RSA 工作在**模 $N$ 整数乘法群** $(\mathbb{Z}/N\mathbb{Z})^*$ 中，安全性依赖于**隐藏群的阶 $\varphi(N)$**。

### 1. 前置数论工具
- **欧拉函数 $\varphi(n)$**：小于等于 $n$ 且与 $n$ 互质的正整数个数。若 $p, q$ 为不同素数，且 $N = pq$，则：
  $$
  \varphi(N) = (p - 1)(q - 1)
  $$
- **欧拉定理**：若 $\gcd(a, N) = 1$，则：
  $$
  a^{\varphi(N)} \equiv 1 \pmod N
  $$
- **费马小定理（特例）**：若 $p$ 为素数且 $p \nmid a$，则 $a^{p-1} \equiv 1 \pmod p$。

### 2. 密钥生成
1. 随机选取两个大素数 $p, q$（$p \neq q$），计算 $N = pq$ 与 $\varphi(N) = (p-1)(q-1)$。
2. 选择公钥指数 $e$，满足 $1 < e < \varphi(N)$ 且 $\gcd(e, \varphi(N)) = 1$（工程中常取 $e = 65537 = 2^{16}+1$）。
3. 使用**扩展欧几里得算法**求解私钥指数 $d$，即 $e$ 在模 $\varphi(N)$ 下的乘法逆元：
   $$
   e \cdot d \equiv 1 \pmod{\varphi(N)} \iff ed = 1 + k \cdot \varphi(N) \quad (k \in \mathbb{Z})
   $$
- **公钥**：$(N, e)$；**私钥**：$d$（$p, q, \varphi(N)$ 必须严格保密或销毁）。

### 3. 加解密与严格正确性证明
设明文为整数 $m \in [0, N-1]$：
- **加密**：$c \equiv m^e \pmod N$
- **解密**：$m' \equiv c^d \equiv (m^e)^d = m^{ed} \pmod N$

下面证明对**任意** $m \in [0, N-1]$ 均有 $m^{ed} \equiv m \pmod N$：

- **情况一：$\gcd(m, N) = 1$**
  直接由欧拉定理：
  $$
  m^{ed} = m^{1 + k\varphi(N)} = m \cdot \left(m^{\varphi(N)}\right)^k \equiv m \cdot 1^k \equiv m \pmod N
  $$

- **情况二：$\gcd(m, N) \neq 1$（借助中国剩余定理 CRT 补全）**
  因 $N = pq$，不妨设 $p \mid m$。
  - 在模 $p$ 下：$m \equiv 0 \pmod p \implies m^{ed} \equiv 0 \equiv m \pmod p$。
  - 在模 $q$ 下：若 $q \mid m$ 则同理成立；若 $q \nmid m$，由费马小定理 $m^{q-1} \equiv 1 \pmod q$，有：
    $$
    m^{ed} = m \cdot m^{k(p-1)(q-1)} = m \cdot \left(m^{q-1}\right)^{k(p-1)} \equiv m \cdot 1^{k(p-1)} \equiv m \pmod q
    $$
  因为 $\gcd(p, q) = 1$，且 $m^{ed} - m$ 同时被 $p$ 和 $q$ 整除，由中国剩余定理必有 $pq \mid (m^{ed} - m)$，即 $m^{ed} \equiv m \pmod N$。

### 4. 陷门本质：为什么求 $\varphi(N)$ 等价于分解 $N$？
攻击者已知 $(N, e)$，只要算出 $\varphi(N)$ 就能直接求出私钥 $d$。而**知道 $\varphi(N)$ 与分解 $N$ 完全等价**：
$$
\begin{cases}
p \cdot q = N \\
p + q = N - \varphi(N) + 1
\end{cases}
$$
$p, q$ 正是一元二次方程 $x^2 - (N - \varphi(N) + 1)x + N = 0$ 的两个根，用求根公式即可直接解出。反之，无法分解 $N$ 就无法得知群阶 $\varphi(N)$，也就无法求出 $d$。

---

## 五、ECC（椭圆曲线密码）的数学推导

ECC 工作在**有限域上的椭圆曲线加法群** $E(\mathbb{F}_p)$ 中。与 RSA 不同，ECC 的群阶是**公开**的，安全性依赖**标量乘法的单向性（ECDLP）**。

### 1. 曲线定义与光滑性条件
在素数有限域 $\mathbb{F}_p$（$p > 3$）上，椭圆曲线由短 Weierstrass 方程定义：
$$
E(\mathbb{F}_p) = \left\{ (x, y) \in \mathbb{F}_p \times \mathbb{F}_p \;\middle|\; y^2 \equiv x^3 + ax + b \pmod p \right\} \cup \{\mathcal{O}\}
$$
参数 $a, b \in \mathbb{F}_p$ 必须满足判别式非零条件：
$$
4a^3 + 27b^2 \not\equiv 0 \pmod p
$$
以保证曲线光滑无奇点（切线处处唯一）。无穷远点 $\mathcal{O}$ 充当加法群的单位元，满足 $P + \mathcal{O} = P$。

### 2. 群运算（点加与倍点）的代数推导
在实数平面上，椭圆曲线点加遵循“**弦切法**”：过 $P, Q$ 作直线交曲线于第三点 $R'$，再将 $R'$ 关于 $x$ 轴对称得到 $R = P + Q$。这套代数规则平移到有限域 $\mathbb{F}_p$ 中严格构成阿贝尔群。

设 $P = (x_1, y_1)$，$Q = (x_2, y_2)$，求 $R = P + Q = (x_3, y_3)$：

1. **逆元情形**：若 $x_1 = x_2$ 且 $y_1 \equiv -y_2 \pmod p$，连线为垂线，交于 $\mathcal{O}$，故 $P + Q = \mathcal{O}$（即 $-P = (x_1, -y_1 \bmod p)$）。
2. **一般情形**：设过 $P, Q$ 的直线为 $y = \lambda(x - x_1) + y_1$，代入 $y^2 = x^3 + ax + b$：
   $$
   \left[\lambda(x - x_1) + y_1\right]^2 = x^3 + ax + b \implies x^3 - \lambda^2 x^2 + \dots = 0
   $$
   直线与曲线的三个交点横坐标 $x_1, x_2, x_3$ 是该三次方程的三个根。由**韦达定理**（三根之和等于二次项系数的相反数）：
   $$
   x_1 + x_2 + x_3 = \lambda^2 \implies x_3 \equiv \lambda^2 - x_1 - x_2 \pmod p
   $$
   第三交点在直线上，纵坐标为 $y_3' = \lambda(x_3 - x_1) + y_1$；关于 $x$ 轴对称取反，得：
   $$
   y_3 \equiv -y_3' \equiv \lambda(x_1 - x_3) - y_1 \pmod p
   $$
3. **斜率 $\lambda$ 的两种求法**：
   - **点加（$P \neq Q$）**：两点连线斜率
     $$
     \lambda \equiv (y_2 - y_1)(x_2 - x_1)^{-1} \pmod p
     $$
   - **倍点（$P = Q$ 且 $y_1 \neq 0$）**：对 $y^2 = x^3 + ax + b$ 隐函数求导，得 $2y\,\mathrm{d}y = (3x^2 + a)\,\mathrm{d}x$，切线斜率为：
     $$
     \lambda \equiv (3x_1^2 + a)(2y_1)^{-1} \pmod p
     $$
   （有限域中的除法均指乘以模 $p$ 逆元。）

### 3. 标量乘法与 ECDLP 单向性
选定公开基点 $G$，其生成的循环子群阶为大素数 $n$（$nG = \mathcal{O}$），定义标量乘法：
$$
Q = kG = \underbrace{G + G + \dots + G}_{k \text{ 次}}
$$
- **正向极快**：将 $k$ 写成二进制，用 **Double-and-Add 算法**只需 $O(\log_2 k)$ 次群运算（256-bit 仅需几百次运算）。
- **逆向极难（ECDLP）**：每一步模 $p$ 折返都彻底打散了几何连续性，给定 $G$ 与 $Q = kG$ 反推 $k$，目前最优经典算法（Pollard's rho）需要 $O(\sqrt{n}) \approx O(2^{128})$ 次运算。

### 4. 协议推导：ECDH 与 ECDSA

#### （1）ECDH（密钥交换）
Alice 选私钥 $d_A$ 公开 $Q_A = d_A G$；Bob 选私钥 $d_B$ 公开 $Q_B = d_B G$。双方利用标量乘的交换律独立算出相同的共享密钥点：
$$
S = d_A Q_B = d_A (d_B G) = (d_A d_B) G = d_B (d_A G) = d_B Q_A
$$
窃听者仅知 $G, d_A G, d_B G$，无法算出 $(d_A d_B)G$（CDH 假设）。

#### （2）ECDSA（数字签名，用于 TLS 与比特币）
设私钥 $d \in [1, n-1]$，公钥 $Q = dG$，消息哈希为整数 $z$：

- **签名**：
  1. 生成一次性随机数 $k \in [1, n-1]$（**绝对不可复用或泄露**）。
  2. 计算 $R = (x_1, y_1) = kG$，令 $r = x_1 \bmod n$（若 $r = 0$ 重选 $k$）。
  3. 计算：
     $$
     s \equiv k^{-1}(z + r \cdot d) \pmod n
     $$
  4. 输出签名 $(r, s)$。

- **验签与正确性推导**（验签方只知 $G, Q, z, r, s$，不知 $d$ 和 $k$）：
  1. 计算 $u_1 \equiv z s^{-1} \pmod n$，$u_2 \equiv r s^{-1} \pmod n$。
  2. 计算点 $R' = u_1 G + u_2 Q$，代入 $Q = dG$ 与 $s \equiv k^{-1}(z + rd) \pmod n$：
     $$
     R' = (z s^{-1})G + (r s^{-1})(dG) = s^{-1}(z + r d)G = s^{-1}(k s)G = kG = R
     $$
  3. 检查 $R'$ 的横坐标 $x_1' \bmod n$ 是否等于 $r$，相等则验签通过。

> **常见工程缺陷（随机数 $k$ 复用攻击）**：若对两条不同消息 $z_1, z_2$ 复用了同一个 $k$，则两次签名的 $r$ 相同，攻击者将两式相减即可直接解出 $k$ 并反推出私钥 $d$：
> $$
> s_1 - s_2 \equiv k^{-1}(z_1 - z_2) \pmod n \implies k \equiv (z_1 - z_2)(s_1 - s_2)^{-1} \pmod n
> $$
> $$
> d \equiv r^{-1}(k s_1 - z_1) \pmod n
> $$
> 历史上 Sony PS3 私钥泄露及多起比特币钱包被盗均源于此。

---

## 六、LWE 格密码的原理与推导

与 RSA/ECC 依赖精确数论结构不同，**LWE（Learning With Errors，带误差学习）**的核心思想是在线性方程组里加入微小噪声。

### 1. 为什么加入噪声后难以求解？
设秘密向量为 $\mathbf{s} \in \mathbb{Z}_q^n$，公开矩阵为 $\mathbf{A} \in \mathbb{Z}_q^{m \times n}$：
- **无噪声时**：$\mathbf{b} = \mathbf{A}\mathbf{s} \pmod q$，用高斯消元法 $O(n^3)$ 即可直接求解。
- **加入微小噪声 $\mathbf{e} \in \mathbb{Z}_q^m$ 后**（每个分量绝对值远小于 $q$）：
  $$
  \mathbf{b} = \mathbf{A}\mathbf{s} + \mathbf{e} \pmod q
  $$
  高斯消元在反复乘以系数并相减的过程中，会把微小误差 $\mathbf{e}$ 迅速放大，很快在模 $q$ 空间中淹没真实解 $\mathbf{s}$。

LWE 有两种等价表述：
- **Search-LWE**：给定 $(\mathbf{A}, \mathbf{b} = \mathbf{A}\mathbf{s} + \mathbf{e} \bmod q)$，求 $\mathbf{s}$。
- **Decision-LWE**：区分 $(\mathbf{A}, \mathbf{A}\mathbf{s} + \mathbf{e} \bmod q)$ 与完全均匀随机的 $(\mathbf{A}, \mathbf{u})$。

### 2. LWE 与高维格（Lattice）的几何对应
给定 $n$ 个线性无关的基向量 $\mathbf{b}_1, \dots, \mathbf{b}_n \in \mathbb{R}^m$，它们的所有**整数线性组合**构成空间中的离散点阵，称为**格**：
$$
\mathcal{L}(\mathbf{B}) = \left\{ \sum_{i=1}^n z_i \mathbf{b}_i \;\middle|\; z_i \in \mathbb{Z} \right\}
$$
高维空间中给定一组狭长倾斜的“坏基”时，**SVP（找最短非零格向量）**与 **CVP（找离目标点最近的格点）**均极其困难。

所有形如 $\mathbf{A}\mathbf{s} \pmod q$ 的点恰好构成一个 $q$-元格；而 $\mathbf{b} = \mathbf{A}\mathbf{s} + \mathbf{e} \pmod q$ 就是把一个格点随机推开了一小段距离 $\mathbf{e}$。因此，**求解 LWE 本质上就是在高维格中求解有界距离译码问题（BDD，CVP 的特例）**。

> **Regev 定理（2005）**：Oded Regev 证明了**最坏情况到平均情况的归约**——如果存在高效算法破解随机生成的 LWE 实例，就能解决**最坏情况**下的高维格近似最短向量问题（GapSVP / SIVP）。这直接弥合了前述“P vs NP 最坏情况”与“密码学平均情况”之间的理论鸿沟。

### 3. Regev 单比特公钥加密方案

- **密钥生成**：
  - 私钥：随机向量 $\mathbf{s} \in \mathbb{Z}_q^n$。
  - 公钥：随机矩阵 $\mathbf{A} \in \mathbb{Z}_q^{m \times n}$，采样小噪声 $\mathbf{e} \leftarrow \chi^m$，计算 $\mathbf{b} = \mathbf{A}\mathbf{s} + \mathbf{e} \pmod q$。公开 $(\mathbf{A}, \mathbf{b})$。

- **加密 1 bit 明文 $m \in \{0, 1\}$**：
  1. 随机生成 0/1 挑选向量 $\mathbf{r} \in \{0, 1\}^m$（相当于随机挑出约一半方程相加）。
  2. 计算密文对 $(\mathbf{u}, v)$：
     $$
     \mathbf{u} = \mathbf{A}^T \mathbf{r} \pmod q
     $$
     $$
     v = \mathbf{b}^T \mathbf{r} + \left\lfloor \frac{q}{2} \right\rfloor \cdot m \pmod q
     $$
  （把 $m = 0$ 留在 $0$ 附近，把 $m = 1$ 搬到模 $q$ 空间的“最远对岸” $\lfloor q/2 \rfloor$。）

- **解密与正确性证明**：
  解密方用私钥 $\mathbf{s}$ 计算 $v - \mathbf{s}^T \mathbf{u} \pmod q$：
  $$
  \begin{aligned}
  v - \mathbf{s}^T \mathbf{u}
  &\equiv \left( \mathbf{b}^T \mathbf{r} + \left\lfloor \frac{q}{2} \right\rfloor m \right) - \mathbf{s}^T (\mathbf{A}^T \mathbf{r}) \pmod q \\
  &\equiv \left( (\mathbf{A}\mathbf{s} + \mathbf{e})^T \mathbf{r} + \left\lfloor \frac{q}{2} \right\rfloor m \right) - (\mathbf{A}\mathbf{s})^T \mathbf{r} \pmod q \\
  &\equiv \mathbf{e}^T \mathbf{r} + \left\lfloor \frac{q}{2} \right\rfloor m \pmod q
  \end{aligned}
  $$
  主项 $(\mathbf{A}\mathbf{s})^T \mathbf{r}$ 相互抵消，仅剩累积小噪声 $\mathbf{e}^T \mathbf{r}$ 与明文编码项。只要参数保证 $|\mathbf{e}^T \mathbf{r}| < \frac{q}{4}$，判断结果离 $0$ 更近还是离 $\lfloor q/2 \rfloor$ 更近，即可无损恢复 $m$。

### 4. 从标准 LWE 到 Ring-LWE 与 Module-LWE

原始 Regev 方案的主要局限是公钥矩阵过大（几百 KB）且一次只加密 1 bit。工程化的演进路径如下：

| 演进阶段 | 主要做法 | 特点与现状 |
| :--- | :--- | :--- |
| 标准 LWE | 普通整数矩阵乘法 $\mathbf{A}\mathbf{s} + \mathbf{e}$ | 安全性假设最直接，但公钥大、速度慢（如 FrodoKEM）。 |
| Ring-LWE | 将向量替换为多项式环 $R_q = \mathbb{Z}_q[X]/(X^n+1)$ 上的多项式 | 1 次多项式乘法等价于 $n$ 行结构化矩阵运算，公钥从 $O(n^2)$ 降至 $O(n)$；配合 NTT（数论变换）可加速至 $O(n \log n)$，一次加密 $n$ bit。 |
| Module-LWE | 在 Ring-LWE 之上采用小维度（$k = 2, 3, 4$）多项式矩阵 | 当前主流标准：兼顾 NTT 运算效率、较小公钥（约 1 KB）与安全冗余，用于 NIST 标准化的 `ML-KEM`（Kyber）与 `ML-DSA`（Dilithium）。 |

### 5. 为什么 LWE 能抵抗量子计算？
Shor 算法之所以能击穿 RSA 与 ECC，是因为它利用量子傅里叶变换（QFT）高效提取严格的全局周期性。而在 LWE 中，人为引入的非周期性微小噪声 $\mathbf{e}$ 破坏了阿贝尔隐子群的周期结构。目前无论经典还是量子计算机，面对高维格问题（如 BKZ 格规约）都需要指数级时间。

---

## 七、非格后量子路线：哈希签名与基于纠错码的 KEM

为了避免后量子生态把安全押注在单一的格密码假设上，密码学界同时发展了两条不依赖格的路线：一条用于数字签名（哈希签名），另一条用于密钥封装（编码密码）。这两条路线放在一起，正好体现了第二章中 Minicrypt 与 Cryptomania 的分界。

### 1. 哈希签名：只靠单向函数的三层构造

哈希签名不依赖数论或格结构，安全性完全建立在哈希函数的单向性与抗碰撞性之上，工程上通常分为三层：

1. **一次性签名（OTS：Lamport / WOTS+）**
   - 以直观的 Lamport 签名为例：对 256-bit 消息哈希，私钥随机生成 256 对秘密数 $(sk_{i,0}, sk_{i,1})$，公钥公开它们的哈希值 $(H(sk_{i,0}), H(sk_{i,1}))$。
   - 签名时，按消息哈希第 $i$ 位是 `0` 还是 `1`，披露对应的原像 $sk_{i,0}$ 或 $sk_{i,1}$；验签方算一遍哈希与公钥比对即可。外人无法从哈希反推原像，因此无法伪造。
   - 工程上通常用基于哈希链的 WOTS+ 压缩体积；但所有 OTS 都有共同限制——同一套密钥只能签一次，否则会同时暴露多个原像导致私钥失效。
2. **默克尔树聚合 $\rightarrow$ 有状态哈希签名（`LMS` / `XMSS`，NIST SP 800-208）**
   - 预先生成大量 OTS 密钥（如 $2^{20}$ 对），把所有 OTS 公钥作为叶子节点构建一棵默克尔树（Merkle Tree），以唯一的树根（Root）作为长期公钥。
   - 第 $k$ 次签名时，用第 $k$ 个叶子的 OTS 私钥签名，并附上该叶子到树根的认证路径（兄弟节点哈希）。
   - 优点是签名紧凑、验签快；缺点是必须严格维护状态计数器（防止快照回滚导致同一叶子复用），因此更适合受控环境下的固件与软件代码签名。
3. **超树 + 随机抽取 $\rightarrow$ 无状态哈希签名（`SLH-DSA` / SPHINCS+，NIST FIPS 205）**
   - 用多层默克尔树嵌套出包含海量叶子（如 $2^{60} \sim 2^{64}$ 个）的超树（Hypertree），每次签名不再递增计数器，而是根据消息随机抽取叶子；最底层改用允许极少量复用的少数次签名（FORS）。
   - 代价是签名体积较大（数 KB 到数十 KB）、签名较慢，但无需维护状态，为格签名（`ML-DSA`）之外保留了一条独立的签名路线。

### 2. 为什么哈希造不出密钥交换？

既然只靠哈希函数就能构造抗量子数字签名，能否同样只靠哈希函数构造密钥交换协议？答案在理论上基本是否定的：

- **Impagliazzo–Rudich 黑盒分离定理（1989）**：证明仅将单向函数（或理想哈希函数）作为黑盒使用时，无法构造出具备指数级安全性的公开密钥交换协议。
- 历史上仅用哈希构造的 **Merkle's Puzzles（默克尔谜题）**，合法双方需要做 $N$ 次哈希运算，窃听者也只需做 $O(N^2)$ 次即可破解——这种二次方安全间隙在工程上远不足以抵御大规模算力。
- 这正好对应第二章五个世界的分界：仅凭单向函数可以构建对称加密、哈希和哈希签名（停留在 Minicrypt），但要让素未谋面的双方在公开网络上安全协商密钥（进入 Cryptomania），必须引入具备特定代数或组合结构的陷门难题。

### 3. 基于纠错码的 KEM（HQC 与 Classic McEliece）

正因为无法只靠哈希构造 KEM，在格密码（`ML-KEM`）之外，NIST 与密码学界重点考察的另一条路线是基于纠错码的密码（Code-based Cryptography）：

- **数学直觉（Syndrome Decoding 难题）**：
  - 接收方秘密选定一个具备高效纠错算法的特殊线性码（如 Goppa 码或准循环码），通过随机变换将其伪装成外表杂乱的公开矩阵作为公钥。
  - 发送方用公开矩阵把随机共享秘密编码，并故意注入一定数量的随机比特错误后发送。
  - 对外人而言，在一般线性码中纠正随机错误是经典的 NP 难问题（伴随式译码 / Syndrome Decoding），目前经典与量子计算机都只有指数级攻击（如信息集译码 ISD）；接收方则可凭私钥还原出原始码结构，高效纠错并恢复共享秘密。
- **两类代表方案**：
  - **HQC（Hamming Quasi-Cyclic）**：已被 NIST 选中推进标准化，作为 `ML-KEM` 之外的非格备用 KEM 路线；它采用准循环结构压缩了密钥体积，性能与带宽开销较为均衡。
  - **Classic McEliece**：1978 年提出、历经长期密码分析检验的保守方案，代价是公钥体积高达数百 KB 至 1 MB，更适合连接复用率高或对极高保守度有要求的特定场景。

---

## 八、如何判断 AI 进展对密码安全的影响

- **数学假设与参数安全**。AI 辅助搜索可能找到更紧的复杂度界、更好的攻击步骤，或者仅适用于特定曲线与参数的算法。判断影响时，应区分常数改进、渐近复杂度变化与实际参数下的攻击成本，再沿着安全归约确认哪些方案依赖受影响的假设。
- **实现与使用条件**。随机数缺陷、侧信道和边界条件错误都可能破坏具体部署。第五章的 ECDSA 随机数复用就是一个例子。这类发现影响哪些系统，取决于它们是否具备相同的实现缺陷或使用条件。

一种方案从数学假设到实际部署有多层安全条件。判断一项新成果的波及范围，先确定它影响哪一层，再沿着共享假设或实现的依赖关系追踪。

---

## 参考延伸

- 工程协议与 PQC 迁移概念手册：[[2026-12-03-pqc-cryptography-concepts-guide.md|从经典公钥到后量子密码（PQC）：现代加密体系核心概念解析]] —— 承接本文底座，展开 TLS 1.3 / SSH / VPN / PKI 中的实际协议机制、HNDL 威胁与混合 PQC 落地。
