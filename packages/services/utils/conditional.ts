export interface FieldLike {
  id: string;
  fieldKey: string;
  conditionalConfig?: any;
  [key: string]: any;
}

export function evaluateConditionalConfig(
  conditionalConfig: any,
  fields: FieldLike[],
  answers: Map<string, any> | Record<string, any>
): boolean {
  if (!conditionalConfig) return true;

  let config = conditionalConfig;
  if (typeof config === "string") {
    try {
      config = JSON.parse(config);
    } catch {
      return true;
    }
  }

  // Extract rules
  const rules: any[] = [];
  if (config?.showIf) {
    rules.push({
      sourceFieldId: config.showIf.sourceFieldId,
      operator: config.showIf.operator,
      value: config.showIf.value,
      action: "show",
    });
  }

  if (Array.isArray(config?.rules)) {
    for (const r of config.rules) {
      rules.push({
        sourceFieldId: r.sourceFieldId,
        sourceFieldKey: r.sourceFieldKey,
        operator: r.operator,
        value: r.value,
        action: r.action ?? "show",
      });
    }
  }

  // Filter only actions that affect visibility
  const visibilityRules = rules.filter((r) => r.action === "show" || r.action === "hide");
  if (visibilityRules.length === 0) return true;

  const logic = config?.logic === "any" ? "any" : "all";

  const isRuleConditionMatched = (rule: any): boolean => {
    const sourceField = fields.find(
      (f) =>
        f.id === rule.sourceFieldId ||
        f.fieldKey === rule.sourceFieldId ||
        (rule.sourceFieldKey && f.fieldKey === rule.sourceFieldKey)
    );
    if (!sourceField) return false;

    let actual: any;
    if (answers instanceof Map) {
      actual = answers.get(sourceField.fieldKey);
    } else if (answers && typeof answers === "object") {
      actual = (answers as any)[sourceField.fieldKey];
    }

    if (
      actual === undefined ||
      actual === null ||
      actual === "" ||
      (Array.isArray(actual) && actual.length === 0)
    ) {
      return false;
    }

    const expected = rule.value;
    const operator = rule.operator;

    if (Array.isArray(actual)) {
      if (operator === "contains") {
        return actual.some((val) => String(val).toLowerCase() === String(expected).toLowerCase());
      }
      if (operator === "equals") {
        return actual.length === 1 && String(actual[0]).toLowerCase() === String(expected).toLowerCase();
      }
      return false;
    }

    const vStr = String(actual).toLowerCase();
    const eStr = String(expected ?? "").toLowerCase();

    switch (operator) {
      case "equals":
        return vStr === eStr;
      case "not_equals":
        return vStr !== eStr;
      case "contains":
        return vStr.includes(eStr);
      case "greater_than":
        return Number(actual) > Number(expected);
      case "less_than":
        return Number(actual) < Number(expected);
      default:
        return false;
    }
  };

  const showRules = visibilityRules.filter((r) => r.action === "show");
  const hideRules = visibilityRules.filter((r) => r.action === "hide");

  let isVisible = true;

  if (showRules.length > 0) {
    if (logic === "any") {
      isVisible = showRules.some((r) => isRuleConditionMatched(r));
    } else {
      isVisible = showRules.every((r) => isRuleConditionMatched(r));
    }
  }

  if (isVisible && hideRules.length > 0) {
    if (logic === "any") {
      const anyHideMatched = hideRules.some((r) => isRuleConditionMatched(r));
      if (anyHideMatched) isVisible = false;
    } else {
      const allHideMatched = hideRules.every((r) => isRuleConditionMatched(r));
      if (allHideMatched) isVisible = false;
    }
  }

  return isVisible;
}
