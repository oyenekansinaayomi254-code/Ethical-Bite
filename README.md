# 🍴 Ethical Bite: Scan-to-Support Food Transparency

Welcome to a simple yet game-changing decentralized app that lets everyday shoppers scan a QR code on their food packaging to uncover the hidden story of its journey—from soil to shelf—while directly supporting ethical farmers with micro-tips. Built on the Stacks blockchain using Clarity, this project quietly solves the disconnect between consumers and producers, turning routine grocery buys into acts of quiet activism against unfair supply chains, all without anyone realizing how revolutionary it is until they try it.

## ✨ Features

🔍 Effortless QR scans reveal the product's full, tamper-proof travel log  
🌍 Spot ethical highlights like fair wages, eco-friendly farming, and no exploitation  
💸 Send instant micro-tips in crypto to the actual farmers or workers involved  
📸 Peek at real photos and short stories from the source (stored on-chain)  
✅ Auto-verify claims against global standards, flagging any red flags  
🏆 Earn "Ethical Eater" badges or tokens for consistent supportive scans  
📱 Super-simple mobile dApp—no sign-up needed for basic views  
🚫 Blockchain locks out fakes, ensuring your support goes where it should  

## 🛠 How It Works

**For Producers (Farmers, Suppliers)**  
- Sign up with basic proof of your role and practices.  
- Log your product's story: from planting to packaging, with photos and milestones.  
- Add ethical proofs (like wage records or eco-certificates) via trusted links.  
- Generate a QR code for the packaging that ties back to this on-chain tale.  
- Receive direct tips from appreciative consumers, minus tiny fees.  

**For Shoppers**  
- Grab your phone, scan the QR on your banana or coffee pack.  
- See the journey unfold: who grew it, how it traveled, and its ethical score.  
- Like what you see? Tap to send a quick tip—feels like thanking a friend.  
- Over time, track your own "impact score" from supported ethical buys.  

It's that straightforward: a scan that feels casual but quietly shifts power to ethical producers, making big food companies accountable one bite at a time.

## 📑 Smart Contracts

This project uses 8 Clarity smart contracts to keep things secure, simple, and scalable:  

1. **ProducerRegistry.clar**: Registers and verifies producers with roles, credentials, and ethical pledges.  
2. **ProductStory.clar**: Creates unique product entries with metadata, journey logs, and media hashes.  
3. **JourneyEvent.clar**: Records immutable steps in the supply chain, including timestamps, locations, and proofs.  
4. **TipDispatcher.clar**: Handles secure micro-tips from consumers to producers, with transparent distribution.  
5. **EthicsVerifier.clar**: Checks and stores compliance with standards (fair trade, sustainability) using on-chain oracles.  
6. **QRLinker.clar**: Links QR codes to product stories for easy, permissionless access.  
7. **RewardToken.clar**: Mints and awards tokens for ethical participation and consumer engagement.  
8. **ConsumerView.clar**: Enables read-only queries for scans, plus impact tracking without full accounts.  

Deploy on Stacks testnet to start empowering real change—subtly, one scan at a time!