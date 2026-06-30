import { connect } from './db';
import { IntakeModel } from './models/intake';
import type { Intake } from './types/intake';

async function seed() {
  await connect();

  const pepsiMax: Intake = {
    date: new Date('2026-06-29'),
    type: 'drink',
    title: 'Pepsi Max',
    items: [
      {
        name: 'Pepsi Max',
        brand: 'Pepsi',
        category: 'drink',
        quantityMl: 330,
        servingDescription: '1 can (330ml)',
        nutrition: {
          caloriesKcal: 1,
          proteinG: 0,
          carbsG: 0,
          fatG: 0,
          saturatedFatG: 0,
          fibreG: 0,
          sugarG: 0,
          saltG: 0.03,
        },
      },
    ],
    totalNutrition: {
      caloriesKcal: 1,
      proteinG: 0,
      carbsG: 0,
      fatG: 0,
      saturatedFatG: 0,
      fibreG: 0,
      sugarG: 0,
      saltG: 0.03,
    },
  };

  const cappuccino: Intake = {
    date: new Date('2026-06-30'),
    type: 'drink',
    title: 'Cappuccino',
    items: [
      {
        name: 'Nespresso Cappuccino',
        brand: 'Nespresso',
        category: 'drink',
        servingDescription: '1 pod with ~30ml semi-skimmed milk',
        quantityMl: 180,
        nutrition: {
          caloriesKcal: 18,
          proteinG: 1.1,
          carbsG: 1.4,
          fatG: 0.8,
          saturatedFatG: 0.5,
          sugarG: 1.4,
          saltG: 0.03,
        },
        source: 'estimated',
      },
    ],
    totalNutrition: {
      caloriesKcal: 18,
      proteinG: 1.1,
      carbsG: 1.4,
      fatG: 0.8,
      saturatedFatG: 0.5,
      sugarG: 1.4,
      saltG: 0.03,
    },
  };

  const tea: Intake = {
    date: new Date('2026-06-29'),
    type: 'drink',
    title: 'Cup of tea',
    items: [
      {
        name: 'Tea with milk',
        category: 'drink',
        servingDescription: '1 cup with ~30ml semi-skimmed milk',
        quantityMl: 250,
        nutrition: {
          caloriesKcal: 18,
          proteinG: 1.1,
          carbsG: 1.4,
          fatG: 0.8,
          saturatedFatG: 0.5,
          sugarG: 1.4,
          saltG: 0.03,
        },
        source: 'estimated',
      },
    ],
    totalNutrition: {
      caloriesKcal: 18,
      proteinG: 1.1,
      carbsG: 1.4,
      fatG: 0.8,
      saturatedFatG: 0.5,
      sugarG: 1.4,
      saltG: 0.03,
    },
  };

  const dinner: Intake = {
    date: new Date('2026-06-29'),
    type: 'dinner',
    title: 'Homemade chilli with rice',
    items: [
      {
        name: 'Homemade chilli',
        category: 'food',
        servingDescription: '1/5 batch',
        nutrition: {
          caloriesKcal: 355,
          proteinG: 42.3,
          carbsG: 25.5,
          fatG: 8.1,
          saturatedFatG: 3.4,
          fibreG: 9.9,
          sugarG: 8.3,
          saltG: 1.17,
        },
        source: 'estimated',
      },
      {
        name: 'White rice',
        category: 'food',
        quantityG: 170,
        servingDescription: '170g cooked rice',
        nutrition: {
          caloriesKcal: 221,
          proteinG: 4.6,
          carbsG: 47.9,
          fatG: 0.5,
          saturatedFatG: 0.2,
          fibreG: 0.7,
          sugarG: 0.2,
          saltG: 0,
        },
        source: 'estimated',
      },
    ],
    totalNutrition: {
      caloriesKcal: 576,
      proteinG: 46.9,
      carbsG: 73.4,
      fatG: 8.6,
      saturatedFatG: 3.5,
      fibreG: 10.6,
      sugarG: 8.5,
      saltG: 1.17,
    },
    notes:
      'Homemade chilli batch made with 750g M&S 5% fat mince, pinto beans, kidney beans, pepper, red onion, chilli, chopped tomatoes, chilli powder, Kallo organic beef stock cube and 100g tomato paste. Batch divided into 5 portions.',
  };

  const breakfast: Omit<Intake, 'totalNutrition'> = {
    date: new Date('2026-06-30'),
    type: 'breakfast',
    title: 'Cereal',
    items: [
      {
        name: 'Dorset Cereal',
        category: 'food',
        servingDescription: '1 bowl',
        nutrition: {
          caloriesKcal: 220,
          proteinG: 6,
          carbsG: 38,
          fatG: 5,
          saturatedFatG: 0.8,
          fibreG: 7,
          sugarG: 8,
          saltG: 0.1,
        },
        source: 'estimated',
      },
      {
        name: 'Semi-skimmed milk',
        category: 'drink',
        quantityMl: 150,
        nutrition: {
          caloriesKcal: 69,
          proteinG: 5.1,
          carbsG: 7.2,
          fatG: 2.6,
          saturatedFatG: 1.6,
          sugarG: 7.2,
          saltG: 0.15,
        },
        source: 'estimated',
      },
      // {
      //   name: 'Frozen Blueberries',
      //   brand: 'Iceland',
      //   category: 'food',
      //   quantityG: 120,
      //   nutrition: {
      //     caloriesKcal: 68,
      //     proteinG: 0.9,
      //     carbsG: 17.4,
      //     fatG: 0.4,
      //     fibreG: 3.0,
      //     sugarG: 12.0,
      //   },
      //   source: 'estimated',
      // },
      // {
      //   name: 'Banana',
      //   category: 'food',
      //   servingDescription: '1 medium',
      //   quantityG: 120,
      //   nutrition: {
      //     caloriesKcal: 105,
      //     proteinG: 1.3,
      //     carbsG: 27,
      //     fatG: 0.3,
      //     fibreG: 3.1,
      //     sugarG: 14.4,
      //   },
      //   source: 'estimated',
      // },
      // {
      //   name: 'Fat Free Greek Style Yogurt',
      //   brand: 'Iceland',
      //   category: 'food',
      //   quantityG: 225,
      //   nutrition: {
      //     caloriesKcal: 135,
      //     proteinG: 12.6,
      //     carbsG: 17.8,
      //     fatG: 1.1,
      //     saturatedFatG: 0.2,
      //     fibreG: 1.1,
      //     sugarG: 17.3,
      //     saltG: 0.45,
      //   },
      //   source: 'label',
      // },
      // {
      //   name: 'Semi-skimmed milk',
      //   category: 'drink',
      //   quantityMl: 200,
      //   nutrition: {
      //     caloriesKcal: 92,
      //     proteinG: 6.8,
      //     carbsG: 9.6,
      //     fatG: 3.4,
      //     saturatedFatG: 2.2,
      //     sugarG: 9.6,
      //     saltG: 0.2,
      //   },
      //   source: 'estimated',
      // },
    ],
  };

  const lunch: Omit<Intake, 'totalNutrition'> = {
    date: new Date('2026-06-29'),
    type: 'lunch',
    title: 'Chicken bean salad',
    items: [
      {
        name: 'Little Gem Lettuce',
        category: 'food',
        quantityG: 100,
        nutrition: {
          caloriesKcal: 14,
          proteinG: 1.3,
          carbsG: 2.2,
          fatG: 0.2,
          fibreG: 1.5,
          sugarG: 1.2,
          saltG: 0.02,
        },
        source: 'estimated',
      },
      {
        name: '5 Bean Mixed Salad',
        brand: 'Napolina',
        category: 'food',
        servingDescription: '1/2 tin',
        quantityG: 120,
        nutrition: {
          caloriesKcal: 130,
          proteinG: 8.2,
          carbsG: 18.8,
          fatG: 1.1,
          saturatedFatG: 0.2,
          fibreG: 7.0,
          sugarG: 1.2,
          saltG: 0.5,
        },
        source: 'estimated',
      },
      {
        name: 'Red Pepper',
        category: 'food',
        quantityG: 60,
        nutrition: {
          caloriesKcal: 19,
          proteinG: 0.6,
          carbsG: 4.5,
          fatG: 0.2,
          fibreG: 1.3,
          sugarG: 2.5,
          saltG: 0.01,
        },
        source: 'estimated',
      },
      {
        name: 'Ready to Eat Roast Chicken Breast',
        brand: 'Tesco',
        category: 'food',
        quantityG: 127,
        servingDescription: '1 breast',
        nutrition: {
          caloriesKcal: 180,
          proteinG: 38.7,
          carbsG: 0,
          fatG: 2.9,
          saturatedFatG: 0.8,
          saltG: 1.3,
        },
        source: 'estimated',
      },
      {
        name: 'Red Cabbage',
        category: 'food',
        quantityG: 15,
        nutrition: {
          caloriesKcal: 5,
          proteinG: 0.2,
          carbsG: 1.1,
          fatG: 0,
          fibreG: 0.4,
          sugarG: 0.5,
          saltG: 0,
        },
        source: 'estimated',
      },
      {
        name: 'PERi-PERi Garlic Sauce',
        brand: "Nando's",
        category: 'food',
        servingDescription: 'Light drizzle (~15g)',
        quantityG: 15,
        nutrition: {
          caloriesKcal: 18,
          proteinG: 0,
          carbsG: 4.0,
          fatG: 0,
          sugarG: 3.8,
          saltG: 0.6,
        },
        source: 'estimated',
      },
    ],
    notes: 'Homemade chicken salad.',
  };

  await IntakeModel.create(pepsiMax);
  console.log('Seeded intake');
  process.exit(0);
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
