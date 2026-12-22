import { useTranslation } from "react-i18next";
import { useAuth } from "../context/authContext";
import type { RowState } from "../hooks/useEditableList";
import type { UserEntry, UserInput } from "../services/user.service";
import { EditableRow } from "./EditableRow";
import { UserForm } from "./UserForm";

interface UserRowProps {
  user: UserEntry;
  state: RowState<UserInput>;
}

export function UserRow({ user, state }: UserRowProps) {
  const { t } = useTranslation();
  const isOwnAccount = useAuth().user?.id === user.id;
  return (
    <EditableRow
      name={user.name}
      state={state}
      deleteMessage={t("users.deleteMessage", { name: user.name })}
      confirmLabel={t("users.confirmDelete")}
      renderForm={(handlers) => (
        <UserForm
          {...handlers}
          isOwnAccount={isOwnAccount}
          initialValues={{ name: user.name, role: user.role, password: "" }}
          submitLabel={t("common.saveChanges")}
        />
      )}
    >
      <p className="font-medium break-words text-ink">
        {user.name}
        {isOwnAccount && <span className="ml-2 font-normal text-muted">{t("users.you")}</span>}
      </p>
      <p className="mt-0.5 text-sm text-muted">{t(`users.roles.${user.role}`)}</p>
    </EditableRow>
  );
}
