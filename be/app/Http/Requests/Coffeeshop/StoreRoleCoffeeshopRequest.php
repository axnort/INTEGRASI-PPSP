<?php

namespace App\Http\Requests\Coffeeshop;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\Rule;
use Illuminate\Validation\Rules\Unique;

class StoreRoleCoffeeshopRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'nama_role_coffeeshop' => $this->input('nama_role_coffeeshop', $this->input('NAMA_ROLE_COFFEESHOP')),
        ]);
    }

    public function rules(): array
    {
        return [
            'nama_role_coffeeshop' => [
                'required',
                'string',
                'max:100',
                $this->uniqueRoleNameRule(),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'nama_role_coffeeshop.required' => 'Nama role wajib diisi.',
            'nama_role_coffeeshop.max' => 'Nama role maksimal 100 karakter.',
            'nama_role_coffeeshop.unique' => 'Role ini sudah ada.',
        ];
    }

    protected function supportsSoftDeleteFlag(): bool
    {
        return Schema::hasColumn('role_coffeeshop', 'IS_DELETE');
    }

    protected function uniqueRoleNameRule(): Unique
    {
        $rule = Rule::unique('role_coffeeshop', 'NAMA_ROLE_COFFEESHOP');

        if (! $this->supportsSoftDeleteFlag()) {
            return $rule;
        }

        return $rule->where(function ($query) {
            $query->where(function ($builder): void {
                $builder->whereNull('IS_DELETE')
                    ->orWhere('IS_DELETE', false);
            });
        });
    }
}
