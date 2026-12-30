// ═══════════════════════════════════════════════════════
//  Database Seed Script
//  Creates demo data: user, AI models, documents,
//  summary, quiz with questions.
//
//  Run:  npm run db:seed   (or  npx tsx prisma/seed.ts)
// ═══════════════════════════════════════════════════════

import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { encrypt } from '../src/utils/encryption';

const prisma = new PrismaClient();

// ── Helpers ──────────────────────────────────────────

function encryptKey(plain: string) {
  const { encrypted, iv, authTag } = encrypt(plain);
  return { encryptedApiKey: encrypted, apiKeyIv: iv, apiKeyAuthTag: authTag };
}

// ── Main ─────────────────────────────────────────────

async function main() {
  console.log('🌱 Seeding database...\n');

  // ── 1. Demo User ─────────────────────────────────

  const passwordHash = await bcrypt.hash('DemoPassword123!', 12);
  const adminPasswordHash = await bcrypt.hash('AdminPassword123!', 12);

  const user = await prisma.user.upsert({
    where: { email: 'demo@documind.ai' },
    update: {},
    create: {
      email: 'demo@documind.ai',
      passwordHash,
      firstName: 'Demo',
      lastName: 'User',
      isVerified: true,
      isActive: true,
    },
  });

  console.log(`  ✅ User created: ${user.email} (${user.id})`);

  // ── 2. Admin User ────────────────────────────────

  const admin = await prisma.user.upsert({
    where: { email: 'admin@documind.ai' },
    update: { isSuperAdmin: true, role: 'ADMIN' },
    create: {
      email: 'admin@documind.ai',
      passwordHash: adminPasswordHash,
      firstName: 'Admin',
      lastName: 'User',
      role: 'ADMIN',
      isSuperAdmin: true,
      isVerified: true,
      isActive: true,
    },
  });

  console.log(`  ✅ Admin created: ${admin.email} (${admin.id})`);

  // ── 2. AI Model Configs ──────────────────────────

  const openaiKey = encryptKey('sk-demo-openai-key-placeholder');
  const anthropicKey = encryptKey('sk-demo-anthropic-key-placeholder');

  const gpt4o = await prisma.aIModelConfig.create({
    data: {
      userId: user.id,
      provider: 'OPENAI',
      modelName: 'gpt-4o',
      displayName: 'My GPT-4o',
      ...openaiKey,
      isDefaultForSummary: true,
      isDefaultForQuiz: false,
      temperature: 0.7,
      maxTokens: 4096,
      topP: 1.0,
      isActive: true,
      totalRequests: 0,
    },
  });

  const claude = await prisma.aIModelConfig.create({
    data: {
      userId: user.id,
      provider: 'ANTHROPIC',
      modelName: 'claude-3-5-sonnet-20241022',
      displayName: 'My Claude',
      ...anthropicKey,
      isDefaultForSummary: false,
      isDefaultForQuiz: true,
      temperature: 0.7,
      maxTokens: 4096,
      topP: 1.0,
      isActive: true,
      totalRequests: 0,
    },
  });

  console.log(`  ✅ Models created: ${gpt4o.displayName}, ${claude.displayName}`);

  // ── 3. Documents ─────────────────────────────────

  const reportDoc = await prisma.document.create({
    data: {
      userId: user.id,
      fileName: 'sample-report.pdf',
      originalName: 'sample-report.pdf',
      mimeType: 'application/pdf',
      fileSize: 245_760, // ~240 KB
      filePath: 'uploads/sample-report.pdf',
      status: 'READY',
      pageCount: 5,
      textContent: [
        'The Q3 2025 financial report indicates a 15% year-over-year increase in total revenue, driven primarily by the expansion of the enterprise SaaS segment. Gross margins improved to 72%, up from 68% in the prior year, reflecting operational efficiencies and a shift toward higher-margin subscription products. Customer acquisition cost decreased by 8% due to improved inbound marketing strategies and a higher organic conversion rate.',
        'Operating expenses remained stable at $12.4 million, with R&D investment accounting for 28% of total spend. The company ended the quarter with $45 million in cash reserves and zero long-term debt. Management has raised full-year guidance, projecting 18-22% revenue growth for fiscal year 2025, supported by a strong pipeline of enterprise contracts and the upcoming launch of the AI-powered analytics module.',
      ].join('\n\n'),
    },
  });

  const lectureDoc = await prisma.document.create({
    data: {
      userId: user.id,
      fileName: 'lecture-notes.txt',
      originalName: 'lecture-notes.txt',
      mimeType: 'text/plain',
      fileSize: 18_432, // ~18 KB
      filePath: 'uploads/lecture-notes.txt',
      status: 'READY',
      pageCount: 3,
      textContent: [
        'Photosynthesis is the biological process by which green plants, algae, and certain bacteria convert light energy into chemical energy stored in glucose. The process occurs primarily in the chloroplasts of plant cells, where chlorophyll absorbs sunlight. The light-dependent reactions take place in the thylakoid membranes and produce ATP and NADPH, while releasing oxygen as a byproduct. The Calvin cycle, occurring in the stroma, uses these energy carriers to fix carbon dioxide into three-carbon sugars that are later assembled into glucose.',
        'Cellular respiration is the complementary process to photosynthesis. During aerobic respiration, cells break down glucose in the presence of oxygen through three main stages: glycolysis in the cytoplasm, the Krebs cycle in the mitochondrial matrix, and the electron transport chain along the inner mitochondrial membrane. The net yield is approximately 36-38 ATP molecules per glucose molecule. Anaerobic respiration, or fermentation, occurs without oxygen and produces significantly less ATP, yielding only 2 ATP molecules per glucose along with ethanol or lactic acid as byproducts.',
      ].join('\n\n'),
    },
  });

  console.log(`  ✅ Documents created: ${reportDoc.originalName}, ${lectureDoc.originalName}`);

  // ── 4. Summary ───────────────────────────────────

  const summary = await prisma.summary.create({
    data: {
      userId: user.id,
      documentId: reportDoc.id,
      modelConfigId: gpt4o.id,
      type: 'BRIEF',
      tokensUsed: 350,
      generationTimeMs: 2100,
      content: [
        'The Q3 2025 financial report highlights strong performance across key metrics. Revenue grew 15% year-over-year, primarily fueled by enterprise SaaS expansion, while gross margins reached 72% thanks to improved operational efficiencies and a strategic shift toward subscription-based products.',
        'The company maintains a healthy financial position with $45 million in cash, no long-term debt, and stable operating expenses. Management has upgraded full-year guidance to 18-22% growth, citing a robust enterprise pipeline and the upcoming AI analytics module launch as key growth catalysts.',
      ].join('\n\n'),
    },
  });

  console.log(`  ✅ Summary created: ${summary.type} for ${reportDoc.originalName}`);

  // ── 5. Quiz + Questions ──────────────────────────

  const quiz = await prisma.quiz.create({
    data: {
      userId: user.id,
      documentId: lectureDoc.id,
      modelConfigId: claude.id,
      title: 'Lecture Notes Quiz',
      difficulty: 'MEDIUM',
      questionCount: 5,
      tokensUsed: 520,
      generationTimeMs: 3400,
    },
  });

  const questions = [
    {
      quizId: quiz.id,
      type: 'MCQ' as const,
      questionText:
        'Where do the light-dependent reactions of photosynthesis primarily take place?',
      options: JSON.stringify([
        'A) Stroma',
        'B) Thylakoid membranes',
        'C) Cytoplasm',
        'D) Mitochondrial matrix',
      ]),
      correctAnswer: 'B',
      explanation:
        'The light-dependent reactions occur in the thylakoid membranes of the chloroplasts, where chlorophyll absorbs sunlight to produce ATP and NADPH.',
      orderIndex: 0,
    },
    {
      quizId: quiz.id,
      type: 'MCQ' as const,
      questionText:
        'Approximately how many ATP molecules are produced per glucose molecule during aerobic respiration?',
      options: JSON.stringify([
        'A) 2',
        'B) 10-12',
        'C) 36-38',
        'D) 100',
      ]),
      correctAnswer: 'C',
      explanation:
        'Aerobic respiration yields approximately 36-38 ATP molecules per glucose molecule through the combined stages of glycolysis, the Krebs cycle, and the electron transport chain.',
      orderIndex: 1,
    },
    {
      quizId: quiz.id,
      type: 'MCQ' as const,
      questionText:
        'Which molecule absorbs sunlight during photosynthesis?',
      options: JSON.stringify([
        'A) ATP',
        'B) NADPH',
        'C) Glucose',
        'D) Chlorophyll',
      ]),
      correctAnswer: 'D',
      explanation:
        'Chlorophyll is the green pigment found in chloroplasts that absorbs sunlight and initiates the light-dependent reactions of photosynthesis.',
      orderIndex: 2,
    },
    {
      quizId: quiz.id,
      type: 'TRUE_FALSE' as const,
      questionText:
        'Anaerobic respiration produces more ATP per glucose molecule than aerobic respiration.',
      options: JSON.stringify(['True', 'False']),
      correctAnswer: 'False',
      explanation:
        'Anaerobic respiration (fermentation) produces only 2 ATP per glucose, far less than the 36-38 ATP produced by aerobic respiration.',
      orderIndex: 3,
    },
    {
      quizId: quiz.id,
      type: 'FILL_BLANK' as const,
      questionText:
        'The Calvin cycle occurs in the _______ of the chloroplast and uses ATP and NADPH to fix carbon dioxide into sugars.',
      options: null,
      correctAnswer: 'stroma',
      explanation:
        'The Calvin cycle (light-independent reactions) takes place in the stroma of the chloroplast, where CO2 is fixed into three-carbon sugars using the ATP and NADPH generated by the light-dependent reactions.',
      orderIndex: 4,
    },
  ];

  await prisma.quizQuestion.createMany({ data: questions });

  console.log(`  ✅ Quiz created: "${quiz.title}" with ${questions.length} questions`);

  // ── Done ─────────────────────────────────────────

  console.log(
    '\n🎉 Seed completed: 1 user, 2 models, 2 documents, 1 summary, 1 quiz\n',
  );
}

// ── Execute ──────────────────────────────────────────

main()
  .catch((error) => {
    console.error('❌ Seed failed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
