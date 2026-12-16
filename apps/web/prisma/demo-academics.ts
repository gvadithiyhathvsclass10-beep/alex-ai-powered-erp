import type { Prisma, PrismaClient } from '@prisma/client'
import { hash } from 'bcryptjs'

const DAY_MS = 24 * 60 * 60 * 1000
const DEMO_PASSWORD = 'password123'

type DemoQuestionPlan = {
  prompt: string
  options?: string[]
  correctAnswer: string | number | number[]
  marks?: number
  explanation?: string
  difficulty?: 'EASY' | 'MEDIUM' | 'HARD'
}

type DemoTestPlan = {
  subjectIndex: number
  title: string
  description: string
  instructions: string
  durationMinutes: number
  testType: 'MCQ' | 'MIXED'
  maxAttempts: number
  negativeMarking?: number
  questions: DemoQuestionPlan[]
  sampleAttempts?: number
}

function startOfDay(daysAgo: number): Date {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  date.setDate(date.getDate() - daysAgo)
  return date
}

function atHour(date: Date, hour: number): Date {
  const next = new Date(date)
  next.setHours(hour, 0, 0, 0)
  return next
}

const ATTENDANCE_TOPICS: Record<string, string[]> = {
  CS201: [
    'Arrays, Linked Lists, and Complexity Analysis',
    'Stacks, Queues, and Applications',
    'Binary Search Trees and Traversals',
    'Graphs: BFS and DFS',
    'Sorting Algorithms Compared',
    'Hashing and Collision Resolution',
    'Dynamic Programming Foundations',
    'Midterm Review and Problem Solving',
  ],
  CS301: [
    'OSI Model and Encapsulation',
    'TCP/IP Protocol Suite',
    'IP Addressing and Subnetting',
    'Routing Protocols: RIP, OSPF, and BGP',
    'Transport Layer: TCP vs UDP',
    'Network Security Fundamentals',
    'DNS, DHCP, and Application Protocols',
    'Review and Troubleshooting Lab',
  ],
  CS302: [
    'ER Modeling and Relational Design',
    'Relational Algebra and SQL Joins',
    'Normalization: 1NF to BCNF',
    'Transactions and ACID Properties',
    'Indexing and Query Plans',
    'Views, Stored Procedures, and Triggers',
    'Query Optimization Workshop',
    'Review and Practice Queries',
  ],
}

const DEFAULT_TOPICS = [
  'Course Orientation and Overview',
  'Core Concepts and Definitions',
  'Applied Problem Solving',
  'Group Discussion and Practice',
  'Case Study Analysis',
  'Review and Q&A',
]

// Relative dates keep the demo looking current no matter when it is seeded.
const ATTENDANCE_PLAN = [
  { daysAgo: 0, period: 1 },
  { daysAgo: 2, period: 2 },
  { daysAgo: 5, period: 1 },
  { daysAgo: 8, period: 3 },
  { daysAgo: 12, period: 2 },
  { daysAgo: 15, period: 1 },
  { daysAgo: 19, period: 3 },
  { daysAgo: 22, period: 2 },
]

const ASSESSMENT_PLAN = [
  {
    name: 'Quiz 1 - Core Concepts',
    type: 'QUIZ' as const,
    maxMarks: 20,
    weight: 0.2,
    daysAgo: 6,
    description: 'Short quiz covering the foundational concepts from the first three weeks.',
  },
  {
    name: 'Midterm Examination',
    type: 'INTERNAL_ASSESSMENT' as const,
    maxMarks: 50,
    weight: 0.5,
    daysAgo: 14,
    description: 'Internal midterm examination covering units 1 through 4.',
  },
  {
    name: 'Assignment 1 - Applied Problems',
    type: 'ASSIGNMENT' as const,
    maxMarks: 25,
    weight: 0.25,
    daysAgo: 21,
    description: 'Take-home assignment with applied problem-solving tasks.',
  },
]

const TEST_PLANS: DemoTestPlan[] = [
  {
    subjectIndex: 0,
    title: 'Data Structures - Midterm Practice Test',
    description:
      'Practice test covering arrays, linked lists, stacks, queues, trees, sorting, and complexity analysis.',
    instructions:
      'Choose the best answer for each question. You may attempt this test twice. There is a small penalty for wrong answers.',
    durationMinutes: 30,
    testType: 'MCQ',
    maxAttempts: 2,
    negativeMarking: 0.25,
    sampleAttempts: 4,
    questions: [
      {
        prompt: 'What is the time complexity of searching for an element in a balanced binary search tree?',
        options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
        correctAnswer: 1,
        explanation: 'A balanced BST halves the search space at every step, giving O(log n).',
        difficulty: 'EASY',
      },
      {
        prompt: 'Which data structure follows the Last In, First Out (LIFO) principle?',
        options: ['Queue', 'Stack', 'Linked List', 'Heap'],
        correctAnswer: 1,
        explanation: 'A stack removes the most recently added element first.',
        difficulty: 'EASY',
      },
      {
        prompt: 'What is the worst-case time complexity of Quick Sort?',
        options: ['O(n log n)', 'O(n^2)', 'O(n)', 'O(log n)'],
        correctAnswer: 1,
        explanation: 'Quick Sort degrades to O(n^2) when the pivot repeatedly splits the array poorly.',
        difficulty: 'MEDIUM',
      },
      {
        prompt: 'Which traversal of a binary search tree visits nodes in ascending order?',
        options: ['Preorder', 'Inorder', 'Postorder', 'Level order'],
        correctAnswer: 1,
        explanation: 'Inorder traversal visits the left subtree, node, then right subtree.',
        difficulty: 'EASY',
      },
      {
        prompt: 'What is the maximum number of nodes at level k of a binary tree (root is level 0)?',
        options: ['2^k', '2^(k-1)', 'k^2', '2k'],
        correctAnswer: 0,
        explanation: 'Each level doubles the number of nodes, so level k holds at most 2^k nodes.',
        difficulty: 'MEDIUM',
      },
      {
        prompt: 'Which of the following is NOT a linear data structure?',
        options: ['Array', 'Linked List', 'Tree', 'Stack'],
        correctAnswer: 2,
        explanation: 'A tree is a hierarchical, non-linear data structure.',
        difficulty: 'MEDIUM',
      },
    ],
  },
  {
    subjectIndex: 1,
    title: 'Computer Networks - Quiz 1',
    description:
      'A quick assessment of OSI layers, TCP/IP, routing, addressing, and network security basics.',
    instructions: 'You have 20 minutes. Each question carries 2 marks and there is one attempt.',
    durationMinutes: 20,
    testType: 'MCQ',
    maxAttempts: 1,
    sampleAttempts: 2,
    questions: [
      {
        prompt: 'Which OSI layer is responsible for routing packets between networks?',
        options: ['Data Link', 'Network', 'Transport', 'Session'],
        correctAnswer: 1,
        explanation: 'The network layer handles logical addressing and routing.',
        difficulty: 'EASY',
      },
      {
        prompt: 'What does TCP provide that UDP does not?',
        options: [
          'Connectionless delivery',
          'Reliable, ordered delivery',
          'Broadcast support',
          'Lower latency',
        ],
        correctAnswer: 1,
        explanation: 'TCP uses acknowledgements and sequencing to provide reliable, ordered delivery.',
        difficulty: 'EASY',
      },
      {
        prompt: 'Which protocol resolves domain names to IP addresses?',
        options: ['DHCP', 'DNS', 'ARP', 'FTP'],
        correctAnswer: 1,
        explanation: 'DNS maps human-readable domain names to IP addresses.',
        difficulty: 'EASY',
      },
      {
        prompt: 'What is the default port number for HTTPS?',
        options: ['21', '25', '443', '8080'],
        correctAnswer: 2,
        explanation: 'HTTPS uses TCP port 443 by default.',
        difficulty: 'EASY',
      },
      {
        prompt: 'Which device forwards packets between different networks?',
        options: ['Hub', 'Switch', 'Router', 'Repeater'],
        correctAnswer: 2,
        explanation: 'Routers forward packets between networks using routing tables.',
        difficulty: 'MEDIUM',
      },
    ],
  },
  {
    subjectIndex: 2,
    title: 'Database Systems - Normalization and SQL Test',
    description:
      'Mixed assessment covering normalization, SQL, keys, transactions, and relational design.',
    instructions:
      'Answer all questions. The MCQ section is graded automatically; the written answer is graded by your instructor.',
    durationMinutes: 35,
    testType: 'MIXED',
    maxAttempts: 1,
    questions: [
      {
        prompt: 'Which normal form eliminates partial dependencies?',
        options: ['1NF', '2NF', '3NF', 'BCNF'],
        correctAnswer: 1,
        explanation: 'Second normal form removes partial dependencies on a composite primary key.',
        difficulty: 'MEDIUM',
      },
      {
        prompt: 'Which SQL clause filters rows before grouping?',
        options: ['HAVING', 'WHERE', 'ORDER BY', 'GROUP BY'],
        correctAnswer: 1,
        explanation: 'WHERE filters individual rows before GROUP BY is applied.',
        difficulty: 'EASY',
      },
      {
        prompt: "What does the 'I' in ACID stand for?",
        options: ['Integrity', 'Isolation', 'Indexing', 'Inheritance'],
        correctAnswer: 1,
        explanation: 'Isolation ensures concurrent transactions do not interfere with each other.',
        difficulty: 'EASY',
      },
      {
        prompt: "Which key uniquely identifies each row and is selected as the table's main identifier?",
        options: ['Foreign key', 'Primary key', 'Candidate key', 'Composite key'],
        correctAnswer: 1,
        explanation: 'A primary key is the candidate key chosen as the main row identifier.',
        difficulty: 'EASY',
      },
      {
        prompt: 'Explain the difference between a primary key and a foreign key.',
        correctAnswer:
          'A primary key uniquely identifies each row in its own table and cannot be null. A foreign key references the primary key of another table and enforces referential integrity.',
        marks: 4,
        explanation: 'Look for uniqueness/non-null for the primary key and referential integrity for the foreign key.',
        difficulty: 'MEDIUM',
      },
    ],
  },
]

const DEMO_LECTURERS = [
  { email: 'prof.smith@techuniversity.edu', firstName: 'John', lastName: 'Smith' },
  { email: 'prof.jones@techuniversity.edu', firstName: 'Sarah', lastName: 'Jones' },
]

const DEMO_STUDENTS = [
  { email: 'alice.student@techuniversity.edu', firstName: 'Alice', lastName: 'Anderson' },
  { email: 'bob.student@techuniversity.edu', firstName: 'Bob', lastName: 'Brown' },
  { email: 'carol.student@techuniversity.edu', firstName: 'Carol', lastName: 'Chen' },
  { email: 'david.student@techuniversity.edu', firstName: 'David', lastName: 'Davis' },
  { email: 'eve.student@techuniversity.edu', firstName: 'Eve', lastName: 'Evans' },
]

const DEMO_SUBJECTS = [
  {
    code: 'CS201',
    name: 'Data Structures and Algorithms',
    credits: 4,
    description: 'Fundamental data structures and algorithmic techniques',
    syllabus:
      'Arrays, Linked Lists, Stacks, Queues, Trees, Graphs, Sorting, Searching, Dynamic Programming',
  },
  {
    code: 'CS301',
    name: 'Computer Networks',
    credits: 3,
    description: 'Fundamentals of computer networking and protocols',
    syllabus: 'OSI Model, TCP/IP, Routing, Switching, Network Security, Wireless Networks',
  },
  {
    code: 'CS302',
    name: 'Database Systems',
    credits: 3,
    description: 'Relational databases, SQL, normalization, and transactions',
    syllabus: 'ER Modeling, SQL, Normalization, Transactions, Indexing, Query Optimization',
  },
]

type DemoSubject = {
  id: string
  code: string
  name: string
  semesterId: string
}

type DemoStudent = {
  id: string
  email: string
}

type DemoFoundation = {
  subjects: DemoSubject[]
  students: DemoStudent[]
  lecturerBySubject: Map<string, string>
  defaultUserId: string
}

async function ensureDemoUser(
  prisma: PrismaClient,
  user: { email: string; firstName: string; lastName: string },
  role: 'LECTURER' | 'STUDENT' | 'ADMIN'
) {
  const existing = await prisma.user.findUnique({ where: { email: user.email } })
  if (existing) return existing

  return prisma.user.create({
    data: {
      email: user.email,
      passwordHash: await hash(DEMO_PASSWORD, 12),
      firstName: user.firstName,
      lastName: user.lastName,
      role,
      isActive: true,
      emailVerified: new Date(),
    },
  })
}

/**
 * Makes sure an institution, department, course, academic year, semester,
 * subjects, demo accounts, lecturer assignments, memberships, and student
 * enrollments exist. Everything is idempotent so this can safely run against
 * a fresh database or an already-seeded one.
 */
async function ensureDemoFoundation(prisma: PrismaClient): Promise<DemoFoundation> {
  const now = new Date()

  let institution =
    (await prisma.institution.findFirst({
      where: { code: 'TU' },
      orderBy: { createdAt: 'asc' },
    })) ?? (await prisma.institution.findFirst({ orderBy: { createdAt: 'asc' } }))

  if (!institution) {
    institution = await prisma.institution.create({
      data: {
        name: 'Tech University',
        code: 'TU',
        domain: 'techuniversity.edu',
        address: '123 Tech Street, Innovation City',
        phone: '+1-555-0100',
        email: 'info@techuniversity.edu',
        settings: {
          attendanceThreshold: 35,
        },
      },
    })
    console.log('[demo-academics] Created demo institution')
  }

  let department = await prisma.department.findFirst({
    where: { institutionId: institution.id, code: 'CS' },
  })
  if (!department) {
    department = await prisma.department.create({
      data: {
        name: 'Computer Science',
        code: 'CS',
        institutionId: institution.id,
        description: 'Department of Computer Science and Engineering',
      },
    })
  }

  let course = await prisma.course.findFirst({
    where: { institutionId: institution.id, code: 'BCS' },
  })
  if (!course) {
    course = await prisma.course.create({
      data: {
        name: 'Bachelor of Computer Science',
        code: 'BCS',
        institutionId: institution.id,
        departmentId: department.id,
        durationYears: 4,
        description: 'Four-year undergraduate program in Computer Science',
      },
    })
  }

  const startYear = now.getMonth() >= 5 ? now.getFullYear() : now.getFullYear() - 1
  const academicYearName = `${startYear}-${startYear + 1}`

  let academicYear = await prisma.academicYear.findFirst({
    where: {
      institutionId: institution.id,
      startDate: { lte: now },
      endDate: { gte: now },
    },
  })
  if (!academicYear) {
    academicYear = await prisma.academicYear.findFirst({
      where: { institutionId: institution.id },
      orderBy: { startDate: 'desc' },
    })
  }
  if (!academicYear) {
    academicYear = await prisma.academicYear.create({
      data: {
        name: academicYearName,
        institutionId: institution.id,
        startDate: new Date(startYear, 5, 1),
        endDate: new Date(startYear + 1, 4, 31),
        isActive: true,
      },
    })
  }

  let semester = await prisma.semester.findFirst({
    where: { institutionId: institution.id, isActive: true },
    orderBy: { startDate: 'desc' },
  })
  if (!semester) {
    semester = await prisma.semester.create({
      data: {
        name: `Fall ${startYear}`,
        number: 1,
        institutionId: institution.id,
        academicYearId: academicYear.id,
        courseId: course.id,
        startDate: new Date(now.getTime() - 90 * DAY_MS),
        endDate: new Date(now.getTime() + 90 * DAY_MS),
        isActive: true,
      },
    })
  }

  const subjects: DemoSubject[] = []
  for (const plan of DEMO_SUBJECTS) {
    let subject = await prisma.subject.findFirst({
      where: { institutionId: institution.id, code: plan.code },
      orderBy: { createdAt: 'asc' },
    })
    if (!subject) {
      subject = await prisma.subject.create({
        data: {
          name: plan.name,
          code: plan.code,
          institutionId: institution.id,
          departmentId: department.id,
          semesterId: semester.id,
          credits: plan.credits,
          description: plan.description,
          syllabus: plan.syllabus,
        },
      })
    }
    subjects.push({
      id: subject.id,
      code: subject.code,
      name: subject.name,
      semesterId: subject.semesterId,
    })
  }

  const demoLecturers = []
  for (const plan of DEMO_LECTURERS) {
    demoLecturers.push(await ensureDemoUser(prisma, plan, 'LECTURER'))
  }

  const demoStudents = []
  for (const plan of DEMO_STUDENTS) {
    demoStudents.push(await ensureDemoUser(prisma, plan, 'STUDENT'))
  }

  const realLecturers = await prisma.user.findMany({
    where: {
      role: 'LECTURER',
      email: { notIn: DEMO_LECTURERS.map((lecturer) => lecturer.email) },
    },
    orderBy: { createdAt: 'asc' },
    take: 2,
  })

  const lecturerIds = [...realLecturers.map((user) => user.id), ...demoLecturers.map((user) => user.id)]

  const lecturerBySubject = new Map<string, string>()
  for (const subject of subjects) {
    for (const [index, lecturerId] of lecturerIds.entries()) {
      await prisma.lecturerAssignment.upsert({
        where: { userId_subjectId: { userId: lecturerId, subjectId: subject.id } },
        update: { isPrimary: index === 0 },
        create: {
          userId: lecturerId,
          subjectId: subject.id,
          isPrimary: index === 0,
        },
      })
    }
    if (lecturerIds[0]) lecturerBySubject.set(subject.id, lecturerIds[0])
  }

  const realStudents = await prisma.user.findMany({
    where: {
      role: 'STUDENT',
      email: { notIn: DEMO_STUDENTS.map((student) => student.email) },
    },
    orderBy: { createdAt: 'asc' },
    take: Math.max(0, 10 - demoStudents.length),
  })

  const admins = await prisma.user.findMany({
    where: { role: 'ADMIN' },
    orderBy: { createdAt: 'asc' },
  })

  const students: DemoStudent[] = [
    ...demoStudents.map((user) => ({ id: user.id, email: user.email })),
    ...realStudents.map((user) => ({ id: user.id, email: user.email })),
  ]

  for (const subject of subjects) {
    for (const student of students) {
      await prisma.subjectEnrollment.upsert({
        where: { userId_subjectId: { userId: student.id, subjectId: subject.id } },
        update: { isActive: true },
        create: {
          userId: student.id,
          subjectId: subject.id,
          semesterId: subject.semesterId,
          enrolledAt: startOfDay(30),
          isActive: true,
        },
      })
    }
  }

  const memberUsers = [
    ...demoLecturers.map((user) => ({ user, role: 'LECTURER' as const })),
    ...demoStudents.map((user) => ({ user, role: 'STUDENT' as const })),
    ...realLecturers.map((user) => ({ user, role: 'LECTURER' as const })),
    ...realStudents.map((user) => ({ user, role: 'STUDENT' as const })),
    ...admins.map((user) => ({ user, role: 'ADMIN' as const })),
  ]
  for (const { user, role } of memberUsers) {
    await prisma.collegeMembership.upsert({
      where: { userId_institutionId: { userId: user.id, institutionId: institution.id } },
      update: { status: 'ACTIVE' },
      create: {
        userId: user.id,
        institutionId: institution.id,
        departmentId: department.id,
        courseId: course.id,
        semesterId: semester.id,
        academicYearId: academicYear.id,
        role,
        status: 'ACTIVE',
        verifiedAt: new Date(),
      },
    })
  }

  let defaultUserId = lecturerIds[0]
  if (!defaultUserId) {
    defaultUserId = (
      await prisma.user.findFirst({
        where: { role: 'ADMIN' },
        orderBy: { createdAt: 'asc' },
      })
    )?.id
  }
  if (!defaultUserId) {
    defaultUserId = (await prisma.user.findFirst({ orderBy: { createdAt: 'asc' } }))?.id
  }
  if (!defaultUserId) {
    throw new Error('Demo academics: no user available to mark attendance or author assessments.')
  }

  return { subjects, students, lecturerBySubject, defaultUserId }
}

export async function seedDemoAcademics(prisma: PrismaClient): Promise<void> {
  const { subjects, students, lecturerBySubject, defaultUserId } =
    await ensureDemoFoundation(prisma)

  let sessionCount = 0
  let recordCount = 0
  const attendanceStatuses = [
    'PRESENT',
    'PRESENT',
    'PRESENT',
    'LATE',
    'ABSENT',
    'PRESENT',
    'EXCUSED',
    'ON_DUTY',
  ] as const

  for (const [subjectIndex, subject] of subjects.entries()) {
    const topics = ATTENDANCE_TOPICS[subject.code] ?? DEFAULT_TOPICS
    const conductedBy = lecturerBySubject.get(subject.id) ?? defaultUserId

    for (const [planIndex, plan] of ATTENDANCE_PLAN.entries()) {
      const sessionDate = startOfDay(plan.daysAgo)
      // Keep today's session at period 1 so the teacher view has an active
      // session as soon as it opens.
      const period = plan.daysAgo === 0 ? 1 : plan.period
      const topic = topics[(subjectIndex + planIndex) % topics.length]

      let session = await prisma.attendanceSession.findFirst({
        where: {
          subjectId: subject.id,
          date: sessionDate,
          period,
        },
      })

      if (!session) {
        session = await prisma.attendanceSession.create({
          data: {
            subjectId: subject.id,
            semesterId: subject.semesterId,
            date: sessionDate,
            period,
            topic,
            conductedBy,
          },
        })
        sessionCount++
      }

      for (const [studentIndex, student] of students.entries()) {
        const status =
          plan.daysAgo === 0
            ? studentIndex % 5 === 3
              ? 'LATE'
              : 'PRESENT'
            : attendanceStatuses[(studentIndex + planIndex) % attendanceStatuses.length]

        const existingRecord = await prisma.attendanceRecord.findFirst({
          where: { sessionId: session.id, userId: student.id },
        })
        if (existingRecord) continue

        await prisma.attendanceRecord.create({
          data: {
            sessionId: session.id,
            userId: student.id,
            status,
            remarks:
              status === 'ABSENT'
                ? 'Please meet the instructor after class.'
                : status === 'LATE'
                  ? 'Arrived after the register was taken.'
                  : null,
            markedBy: conductedBy,
            markedAt: atHour(sessionDate, 9),
          },
        })
        recordCount++
      }
    }
  }

  let assessmentCount = 0
  let resultCount = 0
  const scoreRatios = [0.92, 0.84, 0.76, 0.66, 0.88, 0.58, 0.95, 0.72]

  for (const [subjectIndex, subject] of subjects.entries()) {
    const createdBy = lecturerBySubject.get(subject.id) ?? defaultUserId

    for (const plan of ASSESSMENT_PLAN) {
      const assessmentDate = startOfDay(plan.daysAgo)
      let assessment = await prisma.assessment.findFirst({
        where: { subjectId: subject.id, name: plan.name },
      })

      if (!assessment) {
        assessment = await prisma.assessment.create({
          data: {
            subjectId: subject.id,
            semesterId: subject.semesterId,
            name: plan.name,
            type: plan.type,
            maxMarks: plan.maxMarks,
            weight: plan.weight,
            assessmentDate,
            description: plan.description,
            isPublished: true,
            publishedAt: startOfDay(Math.max(0, plan.daysAgo - 2)),
            createdBy,
          },
        })
        assessmentCount++
      } else if (assessment.description === plan.description && !assessment.isPublished) {
        assessment = await prisma.assessment.update({
          where: { id: assessment.id },
          data: {
            isPublished: true,
            publishedAt: assessment.publishedAt ?? startOfDay(Math.max(0, plan.daysAgo - 2)),
          },
        })
      }

      const gradedAt = startOfDay(Math.max(0, plan.daysAgo - 2))
      const publishedAt = startOfDay(Math.max(0, plan.daysAgo - 1))

      for (const [studentIndex, student] of students.entries()) {
        const existingResult = await prisma.assessmentResult.findFirst({
          where: { assessmentId: assessment.id, userId: student.id },
        })
        if (existingResult) continue

        const ratio = scoreRatios[(subjectIndex + studentIndex) % scoreRatios.length]
        const marksObtained = Math.round(plan.maxMarks * ratio * 10) / 10
        const feedback =
          ratio >= 0.85
            ? 'Excellent work - clear and well-structured answers.'
            : ratio >= 0.7
              ? 'Good effort. Review the areas discussed in class.'
              : 'Needs improvement. Please attend the review session.'

        await prisma.assessmentResult.create({
          data: {
            assessmentId: assessment.id,
            userId: student.id,
            marksObtained,
            feedback,
            gradedBy: createdBy,
            gradedAt,
            isPublished: true,
            publishedAt,
          },
        })
        resultCount++
      }
    }
  }

  let testCount = 0
  let attemptCount = 0
  const now = Date.now()

  for (const plan of TEST_PLANS) {
    const subject = subjects[plan.subjectIndex]
    if (!subject) continue

    const createdBy = lecturerBySubject.get(subject.id) ?? defaultUserId
    const totalMarks = plan.questions.reduce(
      (sum, question) => sum + (question.marks ?? 2),
      0
    )
    const startTime = new Date(now - 2 * DAY_MS)
    const endTime = new Date(now + 45 * DAY_MS)

    let test = await prisma.onlineTest.findFirst({
      where: { subjectId: subject.id, title: plan.title },
    })

    if (!test) {
      test = await prisma.onlineTest.create({
        data: {
          subjectId: subject.id,
          title: plan.title,
          description: plan.description,
          instructions: plan.instructions,
          durationMinutes: plan.durationMinutes,
          totalMarks,
          passingMarks: Math.ceil(totalMarks * 0.4),
          testType: plan.testType,
          negativeMarking: plan.negativeMarking ?? 0,
          maxAttempts: plan.maxAttempts,
          startTime,
          endTime,
          isPublished: true,
          isProctored: false,
          shuffleQuestions: false,
          shuffleOptions: false,
          createdBy,
        },
      })
      testCount++
    } else if (test.description === plan.description) {
      // Keep our demo test active if it is re-seeded after its window closes.
      test = await prisma.onlineTest.update({
        where: { id: test.id },
        data: {
          isPublished: true,
          startTime,
          endTime,
          totalMarks,
        },
      })
    }

    for (const [questionIndex, question] of plan.questions.entries()) {
      const existingQuestion = await prisma.testQuestion.findFirst({
        where: { testId: test.id, questionNumber: questionIndex + 1 },
      })
      if (existingQuestion) continue

      await prisma.testQuestion.create({
        data: {
          testId: test.id,
          questionNumber: questionIndex + 1,
          type: question.options ? 'SINGLE_CORRECT' : 'SHORT_ANSWER',
          prompt: question.prompt,
          options: question.options ?? null,
          correctAnswer: question.correctAnswer as Prisma.InputJsonValue,
          marks: question.marks ?? 2,
          negativeMarks: question.options ? plan.negativeMarking ?? 0 : 0,
          explanation: question.explanation ?? null,
          unit: subject.code,
          topic: plan.title,
          difficulty: question.difficulty ?? 'MEDIUM',
          order: questionIndex,
        },
      })
    }

    const sampleAttempts = Math.min(plan.sampleAttempts ?? 0, students.length)
    if (sampleAttempts === 0) continue

    const questions = await prisma.testQuestion.findMany({
      where: { testId: test.id },
      orderBy: { order: 'asc' },
    })

    for (let studentIndex = 0; studentIndex < sampleAttempts; studentIndex++) {
      const student = students[studentIndex]
      const existingAttempt = await prisma.testAttempt.findFirst({
        where: { testId: test.id, userId: student.id, attemptNumber: 1 },
      })
      if (existingAttempt) continue

      let obtainedMarks = 0
      const answerRows: {
        questionId: string
        answer: Prisma.InputJsonValue
        isCorrect: boolean | null
        marksAwarded: number | null
        timeSpent: number
      }[] = []

      for (const [questionIndex, question] of questions.entries()) {
        if (question.type === 'SINGLE_CORRECT') {
          const options = Array.isArray(question.options) ? question.options : []
          const correctAnswer =
            typeof question.correctAnswer === 'number' ? question.correctAnswer : 0
          // The first sample student gets everything right; each later
          // student misses one more question so the demo has varied scores.
          const answer =
            options.length > 0 && questionIndex < studentIndex
              ? (correctAnswer + 1) % options.length
              : correctAnswer
          const isCorrect = answer === correctAnswer
          const marksAwarded = isCorrect
            ? question.marks
            : question.negativeMarks > 0
              ? -question.negativeMarks
              : 0
          obtainedMarks += marksAwarded
          answerRows.push({
            questionId: question.id,
            answer,
            isCorrect,
            marksAwarded,
            timeSpent: 45 + questionIndex * 10,
          })
        } else if (question.type === 'MULTIPLE_SELECT') {
          const correctAnswers = Array.isArray(question.correctAnswer)
            ? question.correctAnswer
            : []
          obtainedMarks += question.marks
          answerRows.push({
            questionId: question.id,
            answer: correctAnswers,
            isCorrect: true,
            marksAwarded: question.marks,
            timeSpent: 60,
          })
        } else {
          answerRows.push({
            questionId: question.id,
            answer: 'Sample answer submitted for demo purposes.',
            isCorrect: null,
            marksAwarded: null,
            timeSpent: 120,
          })
        }
      }

      const startedAt = new Date(now - (4 + studentIndex) * DAY_MS)
      const submittedAt = new Date(startedAt.getTime() + 20 * 60 * 1000)
      const hasWrittenQuestion = questions.some(
        (question) => !['SINGLE_CORRECT', 'MULTIPLE_SELECT'].includes(question.type)
      )

      const attempt = await prisma.testAttempt.create({
        data: {
          testId: test.id,
          userId: student.id,
          attemptNumber: 1,
          status: 'GRADED',
          startedAt,
          submittedAt,
          timeRemaining: Math.max(0, plan.durationMinutes * 60 - 20 * 60),
          totalMarks,
          obtainedMarks: hasWrittenQuestion ? null : obtainedMarks,
          autoSubmitted: false,
          integrityWarnings: 0,
        },
      })

      await prisma.testAnswer.createMany({
        data: answerRows.map((answer) => ({
          attemptId: attempt.id,
          ...answer,
        })),
        skipDuplicates: true,
      })
      attemptCount++
    }
  }

  console.log(
    `[demo-academics] Added ${sessionCount} attendance sessions, ${recordCount} attendance records, ` +
      `${assessmentCount} assessments, ${resultCount} assessment results, ` +
      `${testCount} online tests, and ${attemptCount} sample test attempts.`
  )
}
