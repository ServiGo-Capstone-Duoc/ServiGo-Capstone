const {
  initializeApp
} = require('firebase-admin/app');

const {
  getAuth
} = require('firebase-admin/auth');

const {
  getFirestore,
  Timestamp
} = require('firebase-admin/firestore');

if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.error('[ServiGo Seed] ERROR: FIRESTORE_EMULATOR_HOST no está definido.');
  console.error('[ServiGo Seed] Ejecución cancelada para proteger Firestore real.');
  process.exit(1);
}

if (!process.env.FIREBASE_AUTH_EMULATOR_HOST) {
  console.error('[ServiGo Seed] ERROR: FIREBASE_AUTH_EMULATOR_HOST no está definido.');
  console.error('[ServiGo Seed] Ejecución cancelada para proteger Authentication real.');
  process.exit(1);
}

const emulatorProjectId =
  process.env.GCLOUD_PROJECT
  || process.env.GOOGLE_CLOUD_PROJECT
  || 'servigo-dev';

initializeApp({
  projectId: emulatorProjectId
});

const db = getFirestore();
const auth = getAuth();

const TEST_PASSWORD = 'ServiGo123!';

const SERVICE_CATALOG = [
  ['gasfiteria-fugas', 'Hogar y Reparaciones Generales', 'Gasfitería y fugas de agua', 20000, 35000, 10],
  ['electricidad-basica', 'Hogar y Reparaciones Generales', 'Electricidad básica', 20000, 45000, 20],
  ['cerrajeria-accesos', 'Hogar y Reparaciones Generales', 'Cerrajería y accesos', 15000, 30000, 30],
  ['carpinteria-reparaciones', 'Hogar y Reparaciones Generales', 'Carpintería y reparaciones menores', 15000, 25000, 40],
  ['linea-blanca-mayor', 'Electrodomésticos y Línea Blanca', 'Lavadoras, secadoras y refrigeradores', 15000, 25000, 50],
  ['aire-acondicionado', 'Climatización y Calefacción', 'Aire acondicionado', 25000, 40000, 80],
  ['soporte-computacional', 'Tecnología y Redes', 'Soporte computacional a domicilio', 20000, 35000, 110],
  ['redes-wifi', 'Tecnología y Redes', 'Redes Wi-Fi y cableado', 25000, 45000, 120]
];

const COMMUNES = [
  {
    name: 'Puente Alto',
    latitude: -33.6117,
    longitude: -70.5758
  },
  {
    name: 'La Florida',
    latitude: -33.5220,
    longitude: -70.5980
  },
  {
    name: 'Maipú',
    latitude: -33.5100,
    longitude: -70.7580
  },
  {
    name: 'Santiago',
    latitude: -33.4489,
    longitude: -70.6693
  },
  {
    name: 'Providencia',
    latitude: -33.4310,
    longitude: -70.6090
  },
  {
    name: 'Ñuñoa',
    latitude: -33.4569,
    longitude: -70.5976
  },
  {
    name: 'Las Condes',
    latitude: -33.4088,
    longitude: -70.5670
  },
  {
    name: 'San Bernardo',
    latitude: -33.5920,
    longitude: -70.6990
  }
];

const CLIENT_SPECS = [
  ['cliente@servigo.test', 'Cliente Test', 'Puente Alto'],
  ['cliente2@servigo.test', 'Camila Rojas', 'La Florida'],
  ['cliente3@servigo.test', 'Diego Muñoz', 'Maipú'],
  ['cliente4@servigo.test', 'Fernanda Silva', 'Providencia']
];

const TECHNICIAN_SPECS = [
  {
    email: 'tecnico@servigo.test',
    name: 'Técnico Test',
    commune: 'Puente Alto',
    specialties: ['Electricidad básica', 'Redes Wi-Fi y cableado'],
    experienceYears: 6,
    ratingBias: 5
  },
  {
    email: 'gasfiter@servigo.test',
    name: 'María Gasfitería',
    commune: 'La Florida',
    specialties: ['Gasfitería y fugas de agua'],
    experienceYears: 9,
    ratingBias: 5
  },
  {
    email: 'carpintero@servigo.test',
    name: 'Carlos Carpintero',
    commune: 'Maipú',
    specialties: ['Carpintería y reparaciones menores'],
    experienceYears: 7,
    ratingBias: 4
  },
  {
    email: 'soporte@servigo.test',
    name: 'Sofía Soporte TI',
    commune: 'Santiago',
    specialties: ['Soporte computacional a domicilio', 'Redes Wi-Fi y cableado'],
    experienceYears: 8,
    ratingBias: 4
  },
  {
    email: 'clima@servigo.test',
    name: 'Andrés Climatización',
    commune: 'Providencia',
    specialties: ['Aire acondicionado'],
    experienceYears: 10,
    ratingBias: 3
  },
  {
    email: 'lineablanca@servigo.test',
    name: 'Paula Línea Blanca',
    commune: 'Ñuñoa',
    specialties: ['Lavadoras, secadoras y refrigeradores'],
    experienceYears: 5,
    ratingBias: 2
  },
  {
    email: 'cerrajero@servigo.test',
    name: 'Luis Cerrajería',
    commune: 'San Bernardo',
    specialties: ['Cerrajería y accesos'],
    experienceYears: 4,
    ratingBias: 3
  }
];

const ADMIN_SPEC = {
  email: 'admin@servigo.test',
  name: 'Administrador Test',
  roles: ['cliente', 'administrador']
};

const SUPERADMIN_SPEC = {
  email: 'superadmin@servigo.test',
  name: 'Superadmin Test',
  roles: ['cliente', 'superadmin']
};

function timestampFromDate(value) {
  return Timestamp.fromDate(value);
}

function daysAgo(days, hour = 12) {
  const value = new Date();
  value.setHours(hour, 0, 0, 0);
  value.setDate(value.getDate() - days);
  return value;
}

function addHours(value, hours) {
  return new Date(
    value.getTime() +
    hours * 60 * 60 * 1000
  );
}

function addDays(value, days) {
  return addHours(
    value,
    days * 24
  );
}

function deterministicOffset(index, multiplier) {
  const raw =
    ((index * multiplier) % 17) - 8;

  return raw * 0.0017;
}

async function ensureAuthUser(email, displayName) {
  try {
    const existingUser =
      await auth.getUserByEmail(email);

    await auth.updateUser(
      existingUser.uid,
      {
        displayName,
        password: TEST_PASSWORD,
        emailVerified: true,
        disabled: false
      }
    );

    return existingUser;

  } catch (error) {
    if (error?.code !== 'auth/user-not-found') {
      throw error;
    }

    return auth.createUser({
      email,
      password: TEST_PASSWORD,
      displayName,
      emailVerified: true,
      disabled: false
    });
  }
}

async function writeUserProfile(user, input) {
  const now = Timestamp.now();

  await db
    .collection('users')
    .doc(user.uid)
    .set(
      {
        uid: user.uid,
        email: input.email,
        displayName: input.displayName,
        phone: input.phone ?? null,
        photoUrl: null,
        commune: input.commune ?? null,
        address: input.address ?? null,
        preferredContact: input.preferredContact ?? 'chat',
        profileVersion: 2,
        roles: input.roles,
        status: 'active',
        averageRating: input.averageRating ?? null,
        ratingCount: input.ratingCount ?? 0,
        createdAt: now,
        updatedAt: now,
        lastLoginAt: now
      },
      {
        merge: true
      }
    );
}

async function cleanSeedCollection(collectionName, prefix) {
  const snapshot =
    await db.collection(collectionName).get();

  const batch = db.batch();
  let count = 0;

  for (const documentSnapshot of snapshot.docs) {
    if (
      documentSnapshot.id.startsWith(prefix)
      || documentSnapshot.data()?.['seedScenario'] === true
    ) {
      batch.delete(documentSnapshot.ref);
      count += 1;
    }
  }

  if (count > 0) {
    await batch.commit();
  }

  console.log(
    `[ServiGo Seed] ${collectionName}: ${count} documentos seed anteriores eliminados.`
  );
}

async function seedCatalog() {
  for (const [id, group, name, visitFeeMin, visitFeeMax, sortOrder] of SERVICE_CATALOG) {
    await db
      .collection('serviceCatalog')
      .doc(id)
      .set(
        {
          id,
          group,
          name,
          visitFeeMin,
          visitFeeMax,
          active: true,
          sortOrder,
          updatedAt: Timestamp.now()
        },
        {
          merge: true
        }
      );
  }
}

async function seedClients() {
  const clients = [];

  for (const [email, displayName, commune] of CLIENT_SPECS) {
    const user =
      await ensureAuthUser(
        email,
        displayName
      );

    await writeUserProfile(
      user,
      {
        email,
        displayName,
        commune,
        address: `${commune} 123`,
        roles: ['cliente']
      }
    );

    clients.push({
      uid: user.uid,
      email,
      displayName,
      commune
    });
  }

  return clients;
}

async function seedTechnicians() {
  const technicians = [];

  for (let index = 0; index < TECHNICIAN_SPECS.length; index += 1) {
    const spec = TECHNICIAN_SPECS[index];
    const user =
      await ensureAuthUser(
        spec.email,
        spec.name
      );

    await writeUserProfile(
      user,
      {
        email: spec.email,
        displayName: spec.name,
        phone: `+56911111${String(index + 1).padStart(3, '0')}`,
        commune: spec.commune,
        roles: ['cliente', 'tecnico']
      }
    );

    const applicationId =
      `seed-application-${index + 1}`;

    await db
      .collection('technicianApplications')
      .doc(applicationId)
      .set(
        {
          id: applicationId,
          userId: user.uid,
          fullName: spec.name,
          rut: `11.111.11${index}-${index + 1}`,
          phone: `+56911111${String(index + 1).padStart(3, '0')}`,
          experienceYears: spec.experienceYears,
          experienceDescription: `Perfil de prueba de ${spec.name} para dashboards y flujo técnico.`,
          specialties: spec.specialties,
          baseCommune: spec.commune,
          serviceRadiusKm: 20,
          hasIdentification: true,
          hasCertifications: index % 2 === 0,
          termsAccepted: true,
          status: 'approved',
          reviewedBy: 'seed-superadmin',
          reviewedAt: Timestamp.now(),
          rejectionReason: null,
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
          seedScenario: true
        },
        {
          merge: true
        }
      );

    await db
      .collection('technicianProfiles')
      .doc(user.uid)
      .set(
        {
          userId: user.uid,
          displayName: spec.name,
          photoUrl: null,
          specialties: spec.specialties,
          experienceYears: spec.experienceYears,
          experienceDescription: `Perfil de prueba de ${spec.name}.`,
          baseCommune: spec.commune,
          serviceRadiusKm: 20,
          hasCertifications: index % 2 === 0,
          publicDescription: `${spec.name} · ${spec.specialties.join(', ')}.`,
          status: 'active',
          accountStatus: 'active',
          createdAt: Timestamp.now(),
          updatedAt: Timestamp.now(),
          createdBy: 'seed-superadmin',
          updatedBy: 'seed-superadmin',
          sourceApplicationId: applicationId,
          seedScenario: true
        },
        {
          merge: true
        }
      );

    technicians.push({
      uid: user.uid,
      ...spec
    });
  }

  return technicians;
}

async function seedAdminUsers() {
  const admin =
    await ensureAuthUser(
      ADMIN_SPEC.email,
      ADMIN_SPEC.name
    );

  await writeUserProfile(
    admin,
    {
      email: ADMIN_SPEC.email,
      displayName: ADMIN_SPEC.name,
      roles: ADMIN_SPEC.roles,
      preferredContact: 'email'
    }
  );

  const superadmin =
    await ensureAuthUser(
      SUPERADMIN_SPEC.email,
      SUPERADMIN_SPEC.name
    );

  await writeUserProfile(
    superadmin,
    {
      email: SUPERADMIN_SPEC.email,
      displayName: SUPERADMIN_SPEC.name,
      roles: SUPERADMIN_SPEC.roles,
      preferredContact: 'email'
    }
  );

  return {
    admin,
    superadmin
  };
}

function technicianForCategory(technicians, category, index) {
  const candidates =
    technicians.filter(
      technician =>
        technician.specialties.includes(category)
    );

  if (candidates.length === 0) {
    return technicians[index % technicians.length];
  }

  return candidates[index % candidates.length];
}

function ratingForTechnician(technician, index) {
  const cycle = [0, 0, 0, -1, 0, 1, -1];
  const base =
    technician.ratingBias +
    cycle[index % cycle.length];

  return Math.max(
    1,
    Math.min(
      5,
      base
    )
  );
}

async function seedOperationalData(clients, technicians) {
  const ratingAccumulator =
    new Map();

  for (const technician of technicians) {
    ratingAccumulator.set(
      technician.uid,
      []
    );
  }

  const statusCycle = [
    'completed',
    'completed',
    'completed',
    'completed',
    'completed',
    'cancelled_client',
    'cancelled_technician',
    'accepted',
    'en_route',
    'in_progress',
    'published',
    'quoted'
  ];

  const serviceCategories =
    SERVICE_CATALOG.map(
      item => item[2]
    );

  const totalServices = 108;

  for (let index = 0; index < totalServices; index += 1) {
    const requestId =
      `seed-service-${String(index + 1).padStart(3, '0')}`;

    const quoteId =
      `seed-quote-${String(index + 1).padStart(3, '0')}`;

    const paymentId =
      `seed-payment-${String(index + 1).padStart(3, '0')}`;

    const client =
      clients[index % clients.length];

    const category =
      serviceCategories[index % serviceCategories.length];

    const technician =
      technicianForCategory(
        technicians,
        category,
        index
      );

    const statusToken =
      statusCycle[index % statusCycle.length];

    const isPublished =
      statusToken === 'published';

    const isCompleted =
      statusToken === 'completed';

    const isCancelledClient =
      statusToken === 'cancelled_client';

    const isCancelledTechnician =
      statusToken === 'cancelled_technician';

    const demandCommune =
      COMMUNES[
        (
          index * 3 +
          serviceCategories.indexOf(category)
        ) % COMMUNES.length
      ];

    /*
     * Los trabajos ya asignados respetan la lógica productiva
     * actual: el técnico atiende en su comuna base.
     * Las solicitudes publicadas conservan demanda territorial
     * diversa, de modo que el dashboard también muestre zonas
     * donde puede no existir cobertura compatible.
     */
    const commune =
      isPublished
        ? demandCommune
        : COMMUNES.find(
            item =>
              item.name === technician.commune
          ) ?? demandCommune;

    const createdAt =
      daysAgo(
        178 -
        Math.floor(
          index * 178 /
          Math.max(
            1,
            totalServices - 1
          )
        ),
        9 + index % 8
      );

    const scheduledAt =
      addDays(
        createdAt,
        2
      );

    const status =
      isCancelledClient || isCancelledTechnician
        ? 'cancelled'
        : statusToken;

    const assignedTechnicianId =
      isPublished
        ? null
        : technician.uid;

    const visitFeeAmount =
      18000 +
      (index % 5) * 2500;

    const laborAmount =
      25000 +
      (index % 7) * 4000;

    const materialsAmount =
      (index % 4) * 3500;

    const otherAmount = 0;

    const totalAmount =
      visitFeeAmount +
      laborAmount +
      materialsAmount +
      otherAmount;

    const acceptedQuoteSnapshot =
      isPublished
        ? null
        : {
            quoteId,
            requestId,
            clientId: client.uid,
            technicianId: technician.uid,
            technicianName: technician.name,
            visitFeeAmount,
            laborAmount,
            materialsAmount,
            otherAmount,
            totalAmount,
            availableDate: timestampFromDate(scheduledAt),
            comment: 'Cotización ficticia generada por el seed de dashboards.',
            acceptedAt: timestampFromDate(
              addHours(
                createdAt,
                4
              )
            )
          };

    const latitude =
      commune.latitude +
      deterministicOffset(
        index,
        7
      );

    const longitude =
      commune.longitude +
      deterministicOffset(
        index,
        11
      );

    const requestData = {
      id: requestId,
      clientId: client.uid,
      clientName: client.displayName,
      category,
      description: `Solicitud demo ${index + 1}: ${category}.`,
      address: `${commune.name} · dirección ficticia seed`,
      commune: commune.name,
      latitude,
      longitude,
      preferredDate: timestampFromDate(scheduledAt),
      timeSlot: `${String(9 + index % 8).padStart(2, '0')}:00`,
      scheduledAt: timestampFromDate(scheduledAt),
      arrivalWindowEndAt: timestampFromDate(
        addHours(
          scheduledAt,
          2
        )
      ),
      urgency:
        index % 9 === 0
          ? 'urgent'
          : index % 4 === 0
            ? 'soon'
            : 'normal',
      photoUrls: [],
      photoPaths: [],
      status,
      assignedTechnicianId,
      acceptedQuoteId:
        isPublished
          ? null
          : quoteId,
      acceptedQuoteSnapshot,
      paymentStatus:
        isCompleted
          ? 'paid'
          : 'pending',
      paymentId:
        isCompleted
          ? paymentId
          : null,
      paidAt:
        isCompleted
          ? timestampFromDate(
              addDays(
                scheduledAt,
                1
              )
            )
          : null,
      paidAmount:
        isCompleted
          ? totalAmount
          : null,
      paymentCurrency:
        isCompleted
          ? 'CLP'
          : null,
      createdAt: timestampFromDate(createdAt),
      updatedAt: timestampFromDate(
        addDays(
          createdAt,
          3
        )
      ),
      seedScenario: true
    };

    if (status === 'en_route') {
      requestData.enRouteAt = timestampFromDate(addHours(scheduledAt, -1));
    }

    if (status === 'in_progress') {
      requestData.enRouteAt = timestampFromDate(addHours(scheduledAt, -2));
      requestData.arrivedAt = timestampFromDate(addHours(scheduledAt, -0.5));
      requestData.startedAt = timestampFromDate(scheduledAt);
    }

    if (isCompleted) {
      requestData.enRouteAt = timestampFromDate(addHours(scheduledAt, -1));
      requestData.arrivedAt = timestampFromDate(addHours(scheduledAt, -0.25));
      requestData.startedAt = timestampFromDate(scheduledAt);
      requestData.completedAt = timestampFromDate(addHours(scheduledAt, 2));
    }

    if (isCancelledClient || isCancelledTechnician) {
      const penaltyPercent =
        isCancelledClient
          ? index % 2 === 0
            ? 50
            : 100
          : 0;

      const cancellationDate =
        isCancelledClient && penaltyPercent === 100
          ? addHours(scheduledAt, -0.5)
          : addHours(scheduledAt, -2);

      requestData.previousStatus = 'accepted';
      requestData.cancelledAt = timestampFromDate(cancellationDate);
      requestData.cancelledBy =
        isCancelledClient
          ? 'client'
          : 'technician';
      requestData.cancelledByUserId =
        isCancelledClient
          ? client.uid
          : technician.uid;
      requestData.cancellationReason =
        isCancelledClient
          ? 'Cambio de planes del cliente (dato ficticio).'
          : 'Imprevisto del técnico (dato ficticio).';
      requestData.cancellationPenaltyPercent = penaltyPercent;
      requestData.cancellationPenaltyBaseAmount = visitFeeAmount;
      requestData.cancellationPenaltyAmount =
        Math.round(
          visitFeeAmount *
          penaltyPercent /
          100
        );
      requestData.cancellationPenaltyStatus =
        penaltyPercent > 0
          ? 'pending'
          : 'not_applicable';
      requestData.cancellationPenaltyReason =
        penaltyPercent === 100
          ? 'one_hour_or_less'
          : penaltyPercent === 50
            ? 'same_day'
            : 'technician_cancelled';
      requestData.cancellationPolicyVersion = '2026-11';
    }

    await db
      .collection('serviceRequests')
      .doc(requestId)
      .set(requestData);

    if (!isPublished) {
      const quoteStatus =
        status === 'quoted'
          ? 'sent'
          : 'accepted';

      await db
        .collection('quotes')
        .doc(quoteId)
        .set({
          id: quoteId,
          requestId,
          clientId: client.uid,
          technicianId: technician.uid,
          technicianName: technician.name,
          visitFeeAmount,
          laborAmount,
          materialsAmount,
          otherAmount,
          totalAmount,
          availableDate: timestampFromDate(scheduledAt),
          scheduleAccepted: true,
          comment: 'Cotización generada por seed para pruebas de dashboard.',
          status: quoteStatus,
          createdAt: timestampFromDate(addHours(createdAt, 2)),
          updatedAt: timestampFromDate(addHours(createdAt, 4)),
          seedScenario: true
        });
    }

    if (isCompleted) {
      await db
        .collection('payments')
        .doc(paymentId)
        .set({
          id: paymentId,
          requestId,
          quoteId,
          clientId: client.uid,
          technicianId: technician.uid,
          amount: totalAmount,
          currency: 'CLP',
          status: 'approved',
          paidAt: timestampFromDate(addDays(scheduledAt, 1)),
          createdAt: timestampFromDate(addHours(scheduledAt, 3)),
          updatedAt: timestampFromDate(addDays(scheduledAt, 1)),
          seedScenario: true
        });

      const rating =
        ratingForTechnician(
          technician,
          index
        );

      await db
        .collection('reviews')
        .doc(requestId)
        .set({
          id: requestId,
          requestId,
          clientId: client.uid,
          technicianId: technician.uid,
          rating,
          comment: `Evaluación ficticia ${rating}/5 para ${technician.name}.`,
          createdAt: timestampFromDate(addDays(scheduledAt, 1)),
          updatedAt: timestampFromDate(addDays(scheduledAt, 1)),
          seedScenario: true
        });

      requestData.reviewId = requestId;
      requestData.reviewedAt = timestampFromDate(addDays(scheduledAt, 1));

      await db
        .collection('serviceRequests')
        .doc(requestId)
        .set(
          {
            reviewId: requestId,
            reviewedAt: timestampFromDate(addDays(scheduledAt, 1))
          },
          {
            merge: true
          }
        );

      ratingAccumulator
        .get(technician.uid)
        .push(rating);
    }

    if (isPublished) {
      for (const candidate of technicians) {
        const specialtyMatches =
          candidate.specialties.includes(category);

        const communeMatches =
          candidate.commune === commune.name;

        if (!specialtyMatches || !communeMatches) {
          continue;
        }

        const opportunityId =
          `${candidate.uid}_${requestId}`;

        await db
          .collection('technicianOpportunities')
          .doc(opportunityId)
          .set({
            id: opportunityId,
            technicianId: candidate.uid,
            requestId,
            clientId: client.uid,
            category,
            commune: commune.name,
            urgency: requestData.urgency,
            matchScore:
              requestData.urgency === 'urgent'
                ? 95
                : requestData.urgency === 'soon'
                  ? 85
                  : 80,
            matchReasons: [
              'Especialidad compatible',
              'Misma comuna'
            ],
            status: 'available',
            notificationPriority: 'priority',
            eligibleForPush: true,
            technicianRating: null,
            technicianRatingCount: 0,
            createdAt: Timestamp.now(),
            updatedAt: Timestamp.now(),
            seedScenario: true
          });
      }
    }
  }

  for (const technician of technicians) {
    const ratings =
      ratingAccumulator.get(technician.uid) ?? [];

    const averageRating =
      ratings.length > 0
        ? Number(
            (
              ratings.reduce(
                (total, value) => total + value,
                0
              ) /
              ratings.length
            ).toFixed(2)
          )
        : null;

    await db
      .collection('users')
      .doc(technician.uid)
      .set(
        {
          averageRating,
          ratingCount: ratings.length,
          updatedAt: Timestamp.now()
        },
        {
          merge: true
        }
      );
  }

  return totalServices;
}

async function seedCancellationDemo(clients, technicians) {
  const client = clients[0];
  const technician = technicians[0];
  const now = new Date();

  const scenarios = [
    {
      id: 'seed-cancel-one-hour',
      scheduledAt: addHours(now, 0.75),
      label: 'Cancelación dentro de 1 hora',
      expectedPenalty: 100
    },
    {
      id: 'seed-cancel-next-day',
      scheduledAt: addHours(now, 30),
      label: 'Cancelación con anticipación',
      expectedPenalty: 0
    }
  ];

  for (let index = 0; index < scenarios.length; index += 1) {
    const scenario = scenarios[index];
    const requestId = scenario.id;
    const quoteId = `${scenario.id}-quote`;
    const visitFeeAmount = 20000;
    const totalAmount = 55000;

    const snapshot = {
      quoteId,
      requestId,
      clientId: client.uid,
      technicianId: technician.uid,
      technicianName: technician.name,
      visitFeeAmount,
      laborAmount: 35000,
      materialsAmount: 0,
      otherAmount: 0,
      totalAmount,
      availableDate: timestampFromDate(scenario.scheduledAt),
      comment: `${scenario.label} · escenario de prueba.`,
      acceptedAt: Timestamp.now()
    };

    await db
      .collection('quotes')
      .doc(quoteId)
      .set({
        id: quoteId,
        requestId,
        clientId: client.uid,
        technicianId: technician.uid,
        technicianName: technician.name,
        visitFeeAmount,
        laborAmount: 35000,
        materialsAmount: 0,
        otherAmount: 0,
        totalAmount,
        availableDate: timestampFromDate(scenario.scheduledAt),
        scheduleAccepted: true,
        comment: `${scenario.label} · escenario de prueba.`,
        status: 'accepted',
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        seedScenario: true
      });

    await db
      .collection('serviceRequests')
      .doc(requestId)
      .set({
        id: requestId,
        clientId: client.uid,
        clientName: client.displayName,
        category: 'Electricidad básica',
        description: `${scenario.label}. Este servicio existe para validar la advertencia de multa.`,
        address: 'Puente Alto · dirección ficticia seed',
        commune: 'Puente Alto',
        latitude: -33.6117 + index * 0.003,
        longitude: -70.5758 + index * 0.003,
        preferredDate: timestampFromDate(scenario.scheduledAt),
        timeSlot: '20:00',
        scheduledAt: timestampFromDate(scenario.scheduledAt),
        arrivalWindowEndAt: timestampFromDate(addHours(scenario.scheduledAt, 2)),
        urgency: 'normal',
        photoUrls: [],
        photoPaths: [],
        status: 'accepted',
        assignedTechnicianId: technician.uid,
        acceptedQuoteId: quoteId,
        acceptedQuoteSnapshot: snapshot,
        paymentStatus: 'pending',
        paymentId: null,
        createdAt: Timestamp.now(),
        updatedAt: Timestamp.now(),
        seedScenario: true,
        seedExpectedCancellationPenaltyPercent: scenario.expectedPenalty
      });
  }

  console.log('[ServiGo Seed] Escenarios de cancelación creados: 2');
}


async function seedDemandAnalytics() {
  const categories =
    SERVICE_CATALOG.slice(0, 6)
      .map(item => item[2]);

  const bands = [
    '09:00-12:00',
    '12:00-16:00',
    '16:00-20:00'
  ];

  const predictionDate =
    new Date().toISOString().slice(0, 10);

  let index = 0;

  for (const category of categories) {
    for (const timeBand of bands) {
      index += 1;

      await db
        .collection('analyticsDemand')
        .doc(`seed-demand-${String(index).padStart(3, '0')}`)
        .set({
          predictionDate,
          category,
          timeBand,
          expectedDemand: 5 + (index * 3) % 18,
          confidence: 0.72 + (index % 5) * 0.04,
          recommendation:
            index % 3 === 0
              ? 'Reforzar cobertura técnica en esta franja.'
              : 'Cobertura esperada dentro de rango normal.',
          createdAt: Timestamp.now(),
          seedScenario: true
        });
    }
  }
}

async function seed() {
  console.log('');
  console.log('=========================================');
  console.log(' SERVIGO - SEED ANALÍTICO LOCAL');
  console.log('=========================================');
  console.log('Proyecto:', emulatorProjectId);
  console.log('Firestore:', process.env.FIRESTORE_EMULATOR_HOST);
  console.log('Auth:', process.env.FIREBASE_AUTH_EMULATOR_HOST);
  console.log('');

  await cleanSeedCollection('serviceRequests', 'seed-service-');
  await cleanSeedCollection('quotes', 'seed-quote-');
  await cleanSeedCollection('payments', 'seed-payment-');
  await cleanSeedCollection('reviews', 'seed-service-');
  await cleanSeedCollection('technicianOpportunities', 'seed-opportunity-');
  await cleanSeedCollection('analyticsDemand', 'seed-demand-');

  await seedCatalog();

  const clients =
    await seedClients();

  const technicians =
    await seedTechnicians();

  const administrators =
    await seedAdminUsers();

  const totalServices =
    await seedOperationalData(
      clients,
      technicians
    );

  await seedCancellationDemo(
    clients,
    technicians
  );

  await seedDemandAnalytics();

  console.log('');
  console.log('=========================================');
  console.log(' SERVIGO EMULATOR SEED COMPLETADO');
  console.log('=========================================');
  console.log(`Clientes: ${clients.length}`);
  console.log(`Técnicos: ${technicians.length}`);
  console.log(`Servicios ficticios: ${totalServices}`);
  console.log('');
  console.log('Credenciales principales (password común: ServiGo123!):');
  console.log('  Cliente:    cliente@servigo.test');
  console.log('  Técnico:    tecnico@servigo.test');
  console.log('  Admin:      admin@servigo.test');
  console.log('  Superadmin: superadmin@servigo.test');
  console.log('');
  console.log('Superadmin UID:', administrators.superadmin.uid);
  console.log('=========================================');
}

seed()
  .then(() => {
    console.log('[ServiGo Seed] Finalizado correctamente.');
    process.exit(0);
  })
  .catch(error => {
    console.error('[ServiGo Seed] ERROR:', error);
    process.exit(1);
  });
