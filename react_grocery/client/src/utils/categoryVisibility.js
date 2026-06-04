const EXCLUDED_CATEGORY_NAMES = new Set(["meat"]);

export const isVisibleCategoryName = (name) => {
    const normalizedName = String(name || "").trim().toLowerCase();
    return normalizedName !== "" && !EXCLUDED_CATEGORY_NAMES.has(normalizedName);
};

export const filterVisibleCategoriesArray = (categories = []) =>
    categories.filter((category) => isVisibleCategoryName(category?.category_name));

export const buildVisibleUniqueCategoryMap = (categories = []) => {
    const uniqueCategories = {};
    const seenNames = new Set();

    categories.forEach((category) => {
        if (!isVisibleCategoryName(category?.category_name)) {
            return;
        }

        if (!seenNames.has(category.category_name)) {
            seenNames.add(category.category_name);
            uniqueCategories[category.category_id] = category.category_name;
        }
    });

    return uniqueCategories;
};

export const filterVisibleCategoryNames = (names = []) =>
    names.filter((name) => isVisibleCategoryName(name));
