import { AuthForm } from './AuthForm';
import { post } from './api';

export function ActivationReminder({ accountPath }: { accountPath: string }) {
  return <AuthForm label="Send activation reminder" onSubmit={async () => {
    await post(`${accountPath}/activation-reminder`);
    return 'Activation reminder requested.';
  }} />;
}
