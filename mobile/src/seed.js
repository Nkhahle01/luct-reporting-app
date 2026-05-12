import React from "react";
import { TouchableOpacity, Text, Alert, ActivityIndicator } from "react-native";
import { db } from "./services/firebase";
import { setDoc, doc, collection, addDoc } from "firebase/firestore";
import academicStructureSeeder from "./utils/seedAcademicStructure";

const facultiesData = [
  {
    id: "FABE",
    data: {
      name: "Faculty of Architecture and Built Environment",
      code: "FABE",
      pl: ["Arabang Maama"],
      prl: ["Mapallo Monoko", "Teboho Ntsaba"],
      yl: ["Boikokobetso Mohlomi"],
    },
  },
  {
    id: "FBMG",
    data: {
      name: "Faculty of Business Management",
      code: "FBMG",
      pl: ["Khopotso Molati", "Kelebone Fosa"],
      prl: [
        "Makatleho Mafura",
        "Joalane Putsoa",
        "Mamello Mahlomola",
        "Likeleko Damane",
        "Motsabi Korotsoane",
      ],
      yl: [
        "Rethabile Maekane",
        "Thabiso Molise",
        "Matseliso Morahanye",
        "Lena Jaase",
      ],
    },
  },
  {
    id: "FCMB",
    data: {
      name: "Faculty of Communication and Media",
      code: "FCMB",
      pl: ["Nketsi Moqasa", "Itumeleng Sekhamane"],
      prl: [
        "Tsepiso Mncina",
        "Teboho Mokonyana",
        "Mpaki Molapo",
        "Thapelo Lebona",
      ],
      yl: [
        "Pusetso Mopeli",
        "Lijeng Ranooe",
        "Morapeli Moseme",
        "Nkopane Mokuena",
      ],
    },
  },
  {
    id: "FCTH",
    data: {
      name: "Faculty of Creative Tourism and Hospitality",
      code: "FCTH",
      pl: ["Maletela Lehlaha", "Kagiso Ikanyeng"],
      prl: ["Lieketseng Maketela", "Tsepang Mahula", "Ngonidzashe Makwindi"],
      yl: ["Renang Commando", "Makarabo Lehoko", "Liopelo Mohapi"],
    },
  },
  {
    id: "FDI",
    data: {
      name: "Faculty of Design and Innovation",
      code: "FDI",
      pl: ["Maseabata Telite", "Makamohelo Liname"],
      prl: ["Thapelo Sebotsa", "Reauboka Mphale", "Maili Moorosi"],
      yl: ["Mphore Mapena", "Itumeleng Martins", "Tholoana Ntuli"],
    },
  },
  {
    id: "FICT",
    data: {
      name: "Faculty of Information Communication Technology",
      code: "FICT",
      pl: ["Kapela Morutwa", "Tsietsi Matjele"],
      prl: [
        "Mpotla Nthunya",
        "Khauhelo Mahlakeng",
        "Batloung Hlabeli",
        "Takura Bhile",
      ],
      yl: [
        "Palesa Ntho",
        "Mabafokeng Mokete",
        "Makamohelo Mathe",
        "Uduak Ebisoh",
      ],
    },
  },
];

const authorizedUsersData = [
  // PLs (Principal Lecturers)
  { name: "Arabang Maama", role: "pl", faculty: "FABE" },
  { name: "Khopotso Molati", role: "pl", faculty: "FBMG" },
  { name: "Kelebone Fosa", role: "pl", faculty: "FBMG" },
  { name: "Nketsi Moqasa", role: "pl", faculty: "FCMB" },
  { name: "Itumeleng Sekhamane", role: "pl", faculty: "FCMB" },
  { name: "Maletela Lehlaha", role: "pl", faculty: "FCTH" },
  { name: "Kagiso Ikanyeng", role: "pl", faculty: "FCTH" },
  { name: "Maseabata Telite", role: "pl", faculty: "FDI" },
  { name: "Makamohelo Liname", role: "pl", faculty: "FDI" },
  { name: "Kapela Morutwa", role: "pl", faculty: "FICT" },
  { name: "Tsietsi Matjele", role: "pl", faculty: "FICT" },

  // PRLs (Programme Leaders)
  {
    name: "Mapallo Monoko",
    role: "prl",
    faculty: "FABE",
    reportsToPL: "Arabang Maama",
  },
  {
    name: "Teboho Ntsaba",
    role: "prl",
    faculty: "FABE",
    reportsToPL: "Arabang Maama",
  },
  {
    name: "Makatleho Mafura",
    role: "prl",
    faculty: "FBMG",
    reportsToPL: "Khopotso Molati",
  },
  {
    name: "Joalane Putsoa",
    role: "prl",
    faculty: "FBMG",
    reportsToPL: "Khopotso Molati",
  },
  {
    name: "Mamello Mahlomola",
    role: "prl",
    faculty: "FBMG",
    reportsToPL: "Khopotso Molati",
  },
  {
    name: "Likeleko Damane",
    role: "prl",
    faculty: "FBMG",
    reportsToPL: "Kelebone Fosa",
  },
  {
    name: "Motsabi Korotsoane",
    role: "prl",
    faculty: "FBMG",
    reportsToPL: "Kelebone Fosa",
  },
  {
    name: "Tsepiso Mncina",
    role: "prl",
    faculty: "FCMB",
    reportsToPL: "Nketsi Moqasa",
  },
  {
    name: "Teboho Mokonyana",
    role: "prl",
    faculty: "FCMB",
    reportsToPL: "Nketsi Moqasa",
  },
  {
    name: "Mpaki Molapo",
    role: "prl",
    faculty: "FCMB",
    reportsToPL: "Itumeleng Sekhamane",
  },
  {
    name: "Thapelo Lebona",
    role: "prl",
    faculty: "FCMB",
    reportsToPL: "Itumeleng Sekhamane",
  },
  {
    name: "Lieketseng Maketela",
    role: "prl",
    faculty: "FCTH",
    reportsToPL: "Maletela Lehlaha",
  },
  {
    name: "Tsepang Mahula",
    role: "prl",
    faculty: "FCTH",
    reportsToPL: "Maletela Lehlaha",
  },
  {
    name: "Ngonidzashe Makwindi",
    role: "prl",
    faculty: "FCTH",
    reportsToPL: "Kagiso Ikanyeng",
  },
  {
    name: "Thapelo Sebotsa",
    role: "prl",
    faculty: "FDI",
    reportsToPL: "Maseabata Telite",
  },
  {
    name: "Reauboka Mphale",
    role: "prl",
    faculty: "FDI",
    reportsToPL: "Maseabata Telite",
  },
  {
    name: "Maili Moorosi",
    role: "prl",
    faculty: "FDI",
    reportsToPL: "Makamohelo Liname",
  },
  {
    name: "Mpotla Nthunya",
    role: "prl",
    faculty: "FICT",
    reportsToPL: "Kapela Morutwa",
  },
  {
    name: "Khauhelo Mahlakeng",
    role: "prl",
    faculty: "FICT",
    reportsToPL: "Kapela Morutwa",
  },
  {
    name: "Batloung Hlabeli",
    role: "prl",
    faculty: "FICT",
    reportsToPL: "Tsietsi Matjele",
  },
  {
    name: "Takura Bhile",
    role: "prl",
    faculty: "FICT",
    reportsToPL: "Tsietsi Matjele",
  },

  // Lecturers (YL)
  {
    name: "Boikokobetso Mohlomi",
    role: "lecturer",
    faculty: "FABE",
    reportsToPRL: "Teboho Ntsaba",
  },
  {
    name: "Rethabile Maekane",
    role: "lecturer",
    faculty: "FBMG",
    reportsToPRL: "Makatleho Mafura",
  },
  {
    name: "Thabiso Molise",
    role: "lecturer",
    faculty: "FBMG",
    reportsToPRL: "Joalane Putsoa",
  },
  {
    name: "Matseliso Morahanye",
    role: "lecturer",
    faculty: "FBMG",
    reportsToPRL: "Mamello Mahlomola",
  },
  {
    name: "Lena Jaase",
    role: "lecturer",
    faculty: "FBMG",
    reportsToPRL: "Motsabi Korotsoane",
  },
  {
    name: "Pusetso Mopeli",
    role: "lecturer",
    faculty: "FCMB",
    reportsToPRL: "Tsepiso Mncina",
  },
  {
    name: "Lijeng Ranooe",
    role: "lecturer",
    faculty: "FCMB",
    reportsToPRL: "Teboho Mokonyana",
  },
  {
    name: "Morapeli Moseme",
    role: "lecturer",
    faculty: "FCMB",
    reportsToPRL: "Mpaki Molapo",
  },
  {
    name: "Nkopane Mokuena",
    role: "lecturer",
    faculty: "FCMB",
    reportsToPRL: "Thapelo Lebona",
  },
  {
    name: "Renang Commando",
    role: "lecturer",
    faculty: "FCTH",
    reportsToPRL: "Lieketseng Maketela",
  },
  {
    name: "Makarabo Lehoko",
    role: "lecturer",
    faculty: "FCTH",
    reportsToPRL: "Tsepang Mahula",
  },
  {
    name: "Liopelo Mohapi",
    role: "lecturer",
    faculty: "FCTH",
    reportsToPRL: "Ngonidzashe Makwindi",
  },
  {
    name: "Mphore Mapena",
    role: "lecturer",
    faculty: "FDI",
    reportsToPRL: "Thapelo Sebotsa",
  },
  {
    name: "Itumeleng Martins",
    role: "lecturer",
    faculty: "FDI",
    reportsToPRL: "Reauboka Mphale",
  },
  {
    name: "Tholoana Ntuli",
    role: "lecturer",
    faculty: "FDI",
    reportsToPRL: "Maili Moorosi",
  },
  {
    name: "Palesa Ntho",
    role: "lecturer",
    faculty: "FICT",
    reportsToPRL: "Mpotla Nthunya",
  },
  {
    name: "Mabafokeng Mokete",
    role: "lecturer",
    faculty: "FICT",
    reportsToPRL: "Khauhelo Mahlakeng",
  },
  {
    name: "Makamohelo Mathe",
    role: "lecturer",
    faculty: "FICT",
    reportsToPRL: "Batloung Hlabeli",
  },
  {
    name: "Uduak Ebisoh",
    role: "lecturer",
    faculty: "FICT",
    reportsToPRL: "Takura Bhile",
  },
];

async function seedDatabase() {
  try {
    console.log("Starting database seeding...");

    // Seed faculties collection
    console.log("Seeding faculties collection...");
    for (const faculty of facultiesData) {
      await setDoc(doc(collection(db, "faculties"), faculty.id), faculty.data);
      console.log(`Added faculty: ${faculty.id} - ${faculty.data.name}`);
    }
    console.log("Faculties collection seeded successfully!");

    // Seed authorizedUsers collection
    console.log("Seeding authorizedUsers collection...");
    for (const user of authorizedUsersData) {
      await addDoc(collection(db, "authorizedUsers"), user);
      console.log(`Added authorized user: ${user.name} (${user.role})`);
    }
    console.log("AuthorizedUsers collection seeded successfully!");

    console.log("Database seeding completed successfully!");
    return { success: true, message: "Database seeded successfully!" };
  } catch (error) {
    console.error("Error seeding database:", error);
    return { success: false, error: error.message };
  }
}

// SeedButton component for temporary use

export function SeedButton() {
  const [loading, setLoading] = React.useState(false);

  const handleSeed = async () => {
    setLoading(true);
    try {
      const result = await seedDatabase();
      if (result.success) {
        Alert.alert("Success", result.message);
      } else {
        Alert.alert("Error", result.error);
      }
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      onPress={handleSeed}
      disabled={loading}
      style={{
        backgroundColor: loading ? "#ccc" : "#4CAF50",
        padding: 15,
        borderRadius: 8,
        alignItems: "center",
      }}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>
          Seed Database
        </Text>
      )}
    </TouchableOpacity>
  );
}

export function SeedAcademicButton() {
  const [loading, setLoading] = React.useState(false);

  const handleSeedAcademicStructure = async () => {
    setLoading(true);
    try {
      const result = await academicStructureSeeder();
      if (result.success) {
        Alert.alert("Success", result.message);
      } else {
        Alert.alert("Error", result.error);
      }
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TouchableOpacity
      onPress={handleSeedAcademicStructure}
      disabled={loading}
      style={{
        backgroundColor: loading ? "#ccc" : "#2196F3",
        padding: 15,
        borderRadius: 8,
        alignItems: "center",
      }}
    >
      {loading ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={{ color: "#fff", fontWeight: "bold", fontSize: 16 }}>
          Seed Academic Structure
        </Text>
      )}
    </TouchableOpacity>
  );
}

export default seedDatabase;
